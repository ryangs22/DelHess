/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

function loadTs(path, alias = {}) {
  const source = fs.readFileSync(path, 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const localRequire = (name) =>
    name === 'server-only' ? {} : alias[name] ?? require(name);

  vm.runInNewContext(
    `(function(exports,require,module){${js}\n})(mod.exports,localRequire,mod)`,
    {
      mod,
      localRequire,
      process,
      Buffer,
      URL,
      AbortController,
      setTimeout,
      clearTimeout,
      TextDecoder,
      fetch: (...args) => global.fetch(...args),
    }
  );

  return mod.exports;
}

const contracts = loadTs('src/lib/calculator/contracts.ts');
const client = loadTs('src/lib/math-engine-client.ts', {
  '@/lib/calculator/contracts': contracts,
});
const good = {
  status: 'exact',
  operation: 'diff',
  result_latex: '3 x^2',
  sympy_expr: 'x',
  approx_value: null,
  result_type: 'scalar',
  shape: [],
  steps: [],
  warnings: [],
  error: null,
  meta: {},
};

test('operation request contracts accept valid payloads and reject invalid combinations', () => {
  const samples = {
    diff: { expression: 'x^3', order: 2 },
    limit: { expression: 'sin(x)/x', point: '0', direction: '+-' },
    integrate: {
      expression: 'x*y',
      bounds: [
        ['x', '0', 'y'],
        ['y', '0', '1'],
      ],
    },
    series: { expression: 'exp(x)', point: '0', n: 5 },
    vector: {
      expression: '(x,y)',
      operation: 'divergence',
      variables: ['x', 'y'],
    },
  };

  for (const [op, payload] of Object.entries(samples)) {
    assert.equal(contracts.calcRequestSchemas[op].safeParse(payload).success, true, op);
  }

  assert.equal(
    contracts.calcRequestSchemas.diff.safeParse({ expression: 'x', order: 9 }).success,
    false
  );
  assert.equal(
    contracts.calcRequestSchemas.integrate.safeParse({ expression: 'x', point_a: '0' }).success,
    false
  );
});

test('response contracts accept scalar, vector, matrix and mathematical special states', () => {
  for (const result_type of ['scalar', 'vector', 'matrix']) {
    assert.equal(
      contracts.responseSchema.safeParse({
        ...good,
        result_type,
        shape: result_type === 'scalar' ? [] : [2],
      }).success,
      true
    );
  }

  for (const status of ['does_not_exist', 'divergent', 'unknown', 'numeric', 'error']) {
    assert.equal(
      contracts.responseSchema.safeParse({ ...good, status, result_latex: null }).success,
      true
    );
  }

  assert.equal(
    contracts.responseSchema.safeParse({ ...good, status: 'made_up' }).success,
    false
  );
});

const originalFetch = global.fetch;
const originalUrl = process.env.MATH_ENGINE_URL;
const originalKey = process.env.MATH_ENGINE_API_KEY;

test.afterEach(() => {
  global.fetch = originalFetch;
  process.env.MATH_ENGINE_URL = originalUrl;
  process.env.MATH_ENGINE_API_KEY = originalKey;
});

function config() {
  process.env.MATH_ENGINE_URL = 'http://127.0.0.1:8000';
  process.env.MATH_ENGINE_API_KEY = 'test-secret';
}

test('HTTP client sends API key and validates successful result', async () => {
  config();
  let request;
  global.fetch = async (url, init) => {
    request = { url: String(url), init };
    return new Response(JSON.stringify(good), { status: 200 });
  };

  assert.equal((await client.calculate('diff', { expression: 'x^3' })).status, 'exact');
  assert.equal(request.init.headers['X-API-Key'], 'test-secret');
  assert.equal(request.url, 'http://127.0.0.1:8000/calc/diff');
});

test('HTTP client rejects missing config without fetching', async () => {
  delete process.env.MATH_ENGINE_URL;
  delete process.env.MATH_ENGINE_API_KEY;
  global.fetch = () => {
    throw Error('fetch should not run');
  };
  await assert.rejects(client.calculate('diff', { expression: 'x' }), /indisponível/);
});

test('HTTP client normalizes network and HTTP failures without retries', async () => {
  config();
  let calls = 0;
  global.fetch = async () => {
    calls++;
    throw Error('private detail');
  };
  await assert.rejects(client.calculate('diff', { expression: 'x' }), /indisponível/);
  assert.equal(calls, 1);

  global.fetch = async () => new Response('secret detail', { status: 500 });
  await assert.rejects(client.calculate('diff', { expression: 'x' }), /Falha no motor/);
});

test('HTTP client rejects malformed JSON and incompatible contracts', async () => {
  config();
  global.fetch = async () => new Response('{', { status: 200 });
  await assert.rejects(client.calculate('diff', { expression: 'x' }), /JSON.*inv/);

  global.fetch = async () =>
    new Response(JSON.stringify({ status: 'exact', operation: 'other' }), { status: 200 });
  await assert.rejects(
    client.calculate('diff', { expression: 'x' }),
    /Contrato de resposta inválido/
  );
});

test('HTTP client enforces response byte limit', async () => {
  config();
  global.fetch = async () => new Response(' '.repeat(270000), { status: 200 });
  await assert.rejects(client.calculate('diff', { expression: 'x' }), /acima do limite/);
});

test('HTTP client supports caller cancellation', async () => {
  config();
  const controller = new AbortController();
  controller.abort();
  global.fetch = async (_url, init) => {
    assert.equal(init.signal.aborted, true);
    throw Error('aborted');
  };
  await assert.rejects(
    client.calculate('diff', { expression: 'x' }, controller.signal),
    /cancelada/
  );
});

test('Route Handler rejects unknown operations and content types', async () => {
  const route = loadTs('src/app/api/calc/[operation]/route.ts', {
    '@/lib/math-engine-client': client,
    '@/lib/calculator/contracts': contracts,
    'next/server': {
      NextResponse: {
        json: (body, init) => Response.json(body, init),
      },
    },
  });

  const unknown = await route.POST(
    new Request('http://local/api/calc/nope', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    }),
    { params: Promise.resolve({ operation: 'nope' }) }
  );
  assert.equal(unknown.status, 404);

  const type = await route.POST(
    new Request('http://local/api/calc/diff', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: '{}',
    }),
    { params: Promise.resolve({ operation: 'diff' }) }
  );
  assert.equal(type.status, 415);
});

test('Route Handler validates payload and enforces stream byte limit without Content-Length', async () => {
  const route = loadTs('src/app/api/calc/[operation]/route.ts', {
    '@/lib/math-engine-client': client,
    '@/lib/calculator/contracts': contracts,
    'next/server': {
      NextResponse: {
        json: (body, init) => Response.json(body, init),
      },
    },
  });

  const invalid = await route.POST(
    new Request('http://local/api/calc/diff', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ expression: 'x', unknown: true }),
    }),
    { params: Promise.resolve({ operation: 'diff' }) }
  );
  assert.equal(invalid.status, 422);

  const big = await route.POST(
    new Request('http://local/api/calc/diff', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ expression: 'x'.repeat(9000) }),
    }),
    { params: Promise.resolve({ operation: 'diff' }) }
  );
  assert.equal(big.status, 413);
});

test('Route Handler caps local concurrency and releases slots after failures', async () => {
  let release;
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  const fakeClient = {
    calculate: async () => {
      await waiting;
      throw new Error('private');
    },
    MathEngineError: client.MathEngineError,
  };
  const route = loadTs('src/app/api/calc/[operation]/route.ts', {
    '@/lib/math-engine-client': fakeClient,
    '@/lib/calculator/contracts': contracts,
    'next/server': {
      NextResponse: {
        json: (body, init) => Response.json(body, init),
      },
    },
  });

  const make = () =>
    route.POST(
      new Request('http://local/api/calc/diff', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{"expression":"x"}',
      }),
      { params: Promise.resolve({ operation: 'diff' }) }
    );

  const pending = Array.from({ length: 12 }, make);
  await new Promise((resolve) => setImmediate(resolve));

  const limited = await make();
  assert.equal(limited.status, 429);

  release();

  const responses = await Promise.all(pending);
  assert.ok(responses.every((response) => response.status === 500));

  const after = await make();
  assert.equal(after.status, 500);
});

if (process.env.MATH_ENGINE_INTEGRATION === '1') {
  test('real FastAPI integration through the Next Route Handler', async () => {
    process.env.MATH_ENGINE_URL = 'http://127.0.0.1:8000';
    process.env.MATH_ENGINE_API_KEY ||= 'local-dev-key';
    const route = loadTs('src/app/api/calc/[operation]/route.ts', {
      '@/lib/math-engine-client': client,
      '@/lib/calculator/contracts': contracts,
      'next/server': {
        NextResponse: {
          json: (body, init) => Response.json(body, init),
        },
      },
    });

    async function call(operation, payload) {
      const response = await route.POST(
        new Request(`http://local/api/calc/${operation}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        }),
        { params: Promise.resolve({ operation }) }
      );
      return { status: response.status, body: await response.json() };
    }

    const cases = [
      ['diff', { expression: 'x**3', variable: 'x' }, 'exact'],
      ['limit', { expression: 'sin(x)/x', variable: 'x', point: '0', direction: '+-' }, 'exact'],
      ['integrate', { expression: 'x**2', variable: 'x' }, 'exact'],
      ['series', { expression: 'exp(x)', variable: 'x', point: '0', n: 5 }, 'exact'],
      ['vector', { expression: '(x**2+y**2)', operation: 'gradient', variables: ['x', 'y'] }, 'exact'],
      ['vector', { expression: '(x**2+y**2)', operation: 'hessian', variables: ['x', 'y'] }, 'exact'],
      ['limit', { expression: '1/x', variable: 'x', point: '0', direction: '+-' }, 'does_not_exist'],
      ['integrate', { expression: '1/x', variable: 'x', point_a: '-1', point_b: '1' }, 'divergent'],
    ];

    for (const [operation, payload, expected] of cases) {
      const result = await call(operation, payload);
      assert.equal(result.status, 200, JSON.stringify(result.body));
      assert.equal(result.body.status, expected);
    }

    const invalid = await call('diff', { expression: 'x', unexpected: 1 });
    assert.equal(invalid.status, 422);
  });
}