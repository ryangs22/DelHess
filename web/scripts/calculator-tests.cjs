/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

const parserSource = fs.readFileSync('src/lib/calculator/latex-parser.ts', 'utf8');
const compiled = ts.transpileModule(parserSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const parserModule = { exports: {} };
vm.runInNewContext(
  `(function(exports,require,module){${compiled}\n})(parserModule.exports,require,parserModule)`,
  { parserModule, require }
);
const convert = parserModule.exports.latexToExpression;

const explicitSource = fs.readFileSync('src/lib/calculator/explicit-operator.ts', 'utf8');
const explicitJs = ts.transpileModule(explicitSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const explicitModule = { exports: {} };
vm.runInNewContext(
  `(function(exports,require,module){${explicitJs}\n})(explicitModule.exports,explicitRequire,explicitModule)`,
  {
    explicitModule,
    explicitRequire: (name) =>
      name === '@/lib/calculator/latex-parser' ? parserModule.exports : require(name),
  }
);

const payloadSource = fs.readFileSync('src/lib/calculator/build-payload.ts', 'utf8');
const payloadJs = ts.transpileModule(payloadSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const payloadModule = { exports: {} };
vm.runInNewContext(
  `(function(exports,require,module){${payloadJs}\n})(payloadModule.exports,payloadRequire,payloadModule)`,
  {
    payloadModule,
    payloadRequire: (name) =>
      name === '@/lib/calculator/latex-parser'
        ? parserModule.exports
        : name === '@/lib/calculator/explicit-operator'
          ? explicitModule.exports
          : require(name),
  }
);
const buildPayload = payloadModule.exports.buildPayload;

const contractsSource = fs.readFileSync('src/lib/calculator/contracts.ts', 'utf8');
const contractsJs = ts.transpileModule(contractsSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const contractsModule = { exports: {} };
vm.runInNewContext(
  `(function(exports,require,module){${contractsJs}\n})(contractsModule.exports,require,contractsModule)`,
  { contractsModule, require }
);
const contracts = contractsModule.exports;

const cases = [
  ['x cubed', 'x^3', '(x)**3'],
  ['polynomial', 'x^2+2x+1', '(((x)**2+2*x)+1)'],
  ['implicit product', '2x(x+1)', '2*x*((x+1))'],
  ['product of groups', '(x+1)(x-1)', '((x+1))*((x-1))'],
  ['negative square', '-x^2', '-(x)**2'],
  ['square of negative', '(-x)^2', '((-x))**2'],
  ['negative exponent', 'x^{-2}', '(x)**(-2)'],
  ['fraction exponent', 'x^{1/2}', '(x)**((1/2))'],
  ['fraction denominator', '\\frac{1}{x+1}', '(1)/((x+1))'],
  ['nested fractions', '\\frac{1}{1+\\frac{1}{x}}', '(1)/((1+(1)/(x)))'],
  ['domain preserving quotient', '\\frac{x^2-1}{x-1}', '(((x)**2-1))/((x-1))'],
  ['square root', '\\sqrt{x+1}', 'sqrt(((x+1)))'],
  ['sine', '\\sin(x)', 'sin((x))'],
  ['cosine', '\\cos(x)', 'cos((x))'],
  ['tangent', '\\tan(x)', 'tan((x))'],
  ['arcsine', '\\arcsin(x)', 'asin((x))'],
  ['arccosine', '\\arccos(x)', 'acos((x))'],
  ['arctangent', '\\arctan(x)', 'atan((x))'],
  ['hyperbolic sine', '\\sinh(x)', 'sinh((x))'],
  ['hyperbolic cosine', '\\cosh(x)', 'cosh((x))'],
  ['hyperbolic tangent', '\\tanh(x)', 'tanh((x))'],
  ['natural log', '\\ln(x)', 'log((x))'],
  ['base two log', '\\log_{2}(x)', 'log((x),(2))'],
  ['absolute value', '|x-1|', 'Abs((x-1))'],
  ['pi', '\\pi', 'pi'],
  ['Euler constant', 'e', 'E'],
  ['positive infinity', '\\infty', 'oo'],
  ['negative infinity', '-\\infty', '-oo'],
  ['decimal remains text', '0.1+0.2', '(0.1+0.2)'],
  ['decimal comma top-level', '0,1+0,2', '(0.1+0.2)'],
  ['2d vector', '(x,y)', '(x,y)'],
  ['3d vector', '(x,y,z)', '(x,y,z)'],
  ['vector with compound components', '(x+1, y^2, \\sin(z))', '((x+1),(y)**2,sin((z)))'],
];

for (const [label, input, expected] of cases) {
  test(`converts ${label}`, () => assert.equal(convert(input), expected));
}

const rejected = [
  ['empty expression', ''],
  ['incomplete fraction', '\\frac{1}'],
  ['incomplete exponent', 'x^'],
  ['unbalanced parenthesis', '(x+1'],
  ['unknown latex command', '\\evil{x}'],
  ['unsupported indexed root', '\\sqrt[3]{-8}'],
  ['unsupported syntax', 'x;alert'],
  ['malformed vector separator', '(x,,y)'],
  ['four component vector', '(x,y,z,t)'],
  ['unsupported imaginary constant', '\\imaginary'],
  ['unmatched absolute value', '|x+1'],
  ['unknown function', '\\foo(x)'],
  ['empty fraction numerator', '\\frac{}{x}'],
  ['unclosed group', '{x+1'],
  ['unexpected closing group', 'x+1}'],
  ['unsupported environment', '\\begin{matrix}x\\end{matrix}'],
];

for (const [label, input] of rejected) {
  test(`rejects ${label}`, () => assert.throws(() => convert(input)));
}

test('preserves operator precedence and right associative powers', () => {
  assert.equal(convert('x+2*3'), '(x+(2*3))');
  assert.equal(convert('x^{2^3}'), '(x)**((2)**3)');
  assert.equal(convert('x^2^3'), '(x)**(2)**3');
});

test('request schemas reject unknown and operation-incompatible fields', () => {
  assert.equal(contracts.calcRequestSchemas.diff.safeParse({ expression: 'x', point: '0' }).success, false);
  assert.equal(contracts.calcRequestSchemas.limit.safeParse({ expression: 'x', extra: true }).success, false);
});

test('integral schema requires paired endpoints and unique bound variables', () => {
  assert.equal(contracts.calcRequestSchemas.integrate.safeParse({ expression: 'x', point_a: '0' }).success, false);
  assert.equal(
    contracts.calcRequestSchemas.integrate.safeParse({
      expression: 'x',
      bounds: [
        ['x', '0', '1'],
        ['x', '0', '2'],
      ],
    }).success,
    false
  );
});

test('vector schema enforces unique dimensions and 3d curl', () => {
  assert.equal(
    contracts.calcRequestSchemas.vector.safeParse({
      expression: '(x,y)',
      operation: 'curl',
      variables: ['x', 'y'],
    }).success,
    false
  );
  assert.equal(
    contracts.calcRequestSchemas.vector.safeParse({
      expression: 'x',
      operation: 'gradient',
      variables: ['x', 'x'],
    }).success,
    false
  );
});

test('response schema accepts valid inconclusive and special states', () => {
  for (const status of ['exact', 'numeric', 'unknown', 'does_not_exist', 'divergent', 'error']) {
    assert.equal(
      contracts.responseSchema.safeParse({
        status,
        operation: 'limit',
        result_latex: null,
        approx_value: null,
        steps: [],
        warnings: [],
        meta: {},
      }).success,
      true
    );
  }
});

const params = {
  expression: 'x^3',
  variable: 'x',
  order: '2',
  point: '0',
  direction: '+-',
  mode: 'indefinite',
  dimension: 2,
  vectorOperation: 'gradient',
  components: ['x', 'y'],
  lower: ['0', '0', '0'],
  upper: ['1', '2', '3'],
  variables: ['x', 'y', 'z'],
  degree: '5',
};

test('builds derivative, limit, and series payloads with converted parameters', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('diff', params))),
    { expression: '(x)**3', variable: 'x', order: 2 }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('limit', { ...params, point: '-\\infty' }))),
    { expression: '(x)**3', variable: 'x', point: '-oo' }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('series', { ...params, point: '2', degree: '4' }))),
    { expression: '(x)**3', variable: 'x', point: '2', n: 4 }
  );
});

test('builds indefinite, definite and multiple integration payloads in backend order', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('integrate', params))),
    { expression: '(x)**3', variable: 'x' }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('integrate', { ...params, mode: 'definite' }))),
    { expression: '(x)**3', variable: 'x', point_a: '0', point_b: '1' }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('integrate', { ...params, mode: 'multiple' }))),
    {
      expression: '(x)**3',
      bounds: [
        ['x', '0', '1'],
        ['y', '0', '2'],
      ],
    }
  );
});

test('builds vector and component payloads and rejects dimension mismatch', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildPayload('vector', params))),
    { expression: '(x)**3', operation: 'gradient', variables: ['x', 'y'] }
  );
  assert.deepEqual(
    JSON.parse(
      JSON.stringify(
        buildPayload('vector', {
          ...params,
          vectorOperation: 'curl',
          dimension: 3,
          components: ['-y', 'x', '0'],
        })
      )
    ),
    { expression: '(-y,x,0)', operation: 'curl', variables: ['x', 'y', 'z'] }
  );
  assert.throws(
    () => buildPayload('vector', { ...params, vectorOperation: 'curl', dimension: 2 }),
    /três dimensões/
  );
});

test('recognizes explicit second and partial derivatives without parsing operator notation algebraically', () => {
  const second = explicitModule.exports.extractExplicitOperator('\\frac{d^2}{dx^2}\\left(x^4\\right)');
  assert.equal(second.operation, 'diff');
  assert.equal(second.expression, 'x^4');
  assert.equal(second.order, 2);

  const partial = explicitModule.exports.extractExplicitOperator(
    '\\frac{\\partial}{\\partial x}\\left(x^2y^3\\right)'
  );
  assert.equal(partial.variable, 'x');
  assert.equal(partial.expression, 'x^2y^3');

  assert.equal(
    buildPayload('diff', {
      ...params,
      order: '2',
      expression: '\\frac{d^2}{dx^2}\\left(x^4\\right)',
    }).order,
    2
  );
});

test('recognizes explicit bilateral and one-sided limit notation', () => {
  const bilateral = explicitModule.exports.extractExplicitOperator('\\lim_{x\\to0}\\frac{1}{x}');
  assert.deepEqual(
    JSON.parse(JSON.stringify(bilateral)),
    {
      operation: 'limit',
      expression: '\\frac{1}{x}',
      variable: 'x',
      point: '0',
      direction: '+-',
    }
  );
});

test('recognizes explicit supported integrals without treating the integral sign as algebra', () => {
  const indefinite = explicitModule.exports.extractExplicitOperator('\\int x^2 \\, dx');
  assert.equal(indefinite.variable, 'x');
  assert.equal(indefinite.expression, 'x^2');

  const defined = explicitModule.exports.extractExplicitOperator('\\int_{0}^{2} x^2 \\, dx');
  assert.equal(defined.lower, '0');
  assert.equal(defined.upper, '2');

  assert.deepEqual(
    JSON.parse(
      JSON.stringify(
        buildPayload('integrate', {
          ...params,
          mode: 'definite',
          expression: '\\int_{0}^{2} x^2 \\, dx',
        })
      )
    ),
    { expression: '(x)**2', point_a: '0', point_b: '2', variable: 'x' }
  );
});

// Regressões do encerramento da Fase 3.
function loadCalculatorHelper(filename, aliases = {}) {
  const source = fs.readFileSync(`src/lib/calculator/${filename}.ts`, 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const loaded = { exports: {} };
  const resolve = (name) => (Object.hasOwn(aliases, name) ? aliases[name] : require(name));

  vm.runInNewContext(
    `(function(exports,require,module){${js}\n})(loaded.exports,resolve,loaded)`,
    { loaded, resolve }
  );

  return loaded.exports;
}

const integralEditor = loadCalculatorHelper('integral-editor', {
  '@/lib/calculator/explicit-operator': explicitModule.exports,
});
const vectorDisplay = loadCalculatorHelper('vector-display');
const extract = explicitModule.exports.extractExplicitOperator;
const plain = (value) => JSON.parse(JSON.stringify(value));

test('recognizes double integrals in inner-to-outer order', () => {
  const expression = '\\int_{0}^{1}\\int_{0}^{y}(x+y)\\,dx\\,dy';
  const payload = plain(buildPayload('integrate', { ...params, expression }));
  assert.deepEqual(payload.bounds, [
    ['x', '0', 'y'],
    ['y', '0', '1'],
  ]);
  assert.equal(payload.expression, '((x+y))');
  assert.equal(contracts.calcRequestSchemas.integrate.safeParse(payload).success, true);
});

test('recognizes triple integrals and spaced differential variants', () => {
  const expression = '\\int_0^4\\,\\int^3_0\\int_0^2 xyz\\,\\mathrm{d}x\\,\\mathrm{dy}\\,\\differentialD z';
  const payload = plain(buildPayload('integrate', { ...params, expression }));
  assert.deepEqual(payload.bounds, [
    ['x', '0', '2'],
    ['y', '0', '3'],
    ['z', '0', '4'],
  ]);
  assert.equal(payload.expression, 'x*y*z');
});

test('recognizes ungrouped endpoints and plain dx dy', () => {
  assert.deepEqual(plain(extract('\\int_0^1\\int_0^2 xy dx dy').bounds), [
    { variable: 'x', lower: '0', upper: '2' },
    { variable: 'y', lower: '0', upper: '1' },
  ]);
});

test('rejects repeated variables in explicit integrals', () => {
  assert.throws(
    () => buildPayload('integrate', { ...params, expression: '\\int_0^1\\int_0^2 xy dx dx' }),
    /distintas/
  );
});

test('rejects missing or extra differentials and incomplete multiple limits', () => {
  assert.throws(() => extract('\\int_0^1\\int_0^2 xy dx'), /diferencial/i);
  assert.throws(() => extract('\\int_0^1 x\\,dx\\,dy'), /diferenciais/i);
  assert.throws(
    () => buildPayload('integrate', { ...params, expression: '\\int_0^1\\int xy dx dy' }),
    /limite inferior/
  );
  assert.throws(
    () => buildPayload('integrate', { ...params, expression: '\\iint xy dx dy' }),
    /limite inferior/
  );
});

test('shortcut promotes blank indefinite, defined, double and triple without duplicating variables', () => {
  const a = integralEditor.makeIntegralShortcut('int', 'xy', params);
  const b = integralEditor.makeIntegralShortcut('int', a, params, true);
  const c = integralEditor.makeIntegralShortcut('defint', b, params, true);
  const d = integralEditor.makeIntegralShortcut('defint', c, params, true);

  assert.equal(extract(a).lower, undefined);
  assert.equal(extract(a).expression, '#?');
  assert.equal(extract(b).lower, '#?');
  assert.deepEqual(
    plain(extract(c).bounds.map((v) => v.variable)),
    ['x', 'y']
  );
  assert.deepEqual(
    plain(extract(d).bounds.map((v) => v.variable)),
    ['x', 'y', 'z']
  );
  assert.equal(extract(d).expression, '#?');
  assert.equal(integralEditor.makeIntegralShortcut('defint', d, params, true), d);
});

test('pasted integrals sync UI parameters, including missing bounds instead of stale defaults', () => {
  const expression = '\\int_0^4\\int_0^3\\int_0^2 xyz dx dy dz';
  const synced = integralEditor.syncIntegralParams(params, extract(expression));
  assert.equal(synced.mode, 'multiple');
  assert.equal(synced.dimension, 3);
  assert.deepEqual(plain(synced.variables), ['x', 'y', 'z']);
  assert.deepEqual(plain(synced.upper), ['2', '3', '4']);

  const missing = integralEditor.syncIntegralParams(params, extract('\\int_0^1\\int_0 xy dx dy'));
  assert.equal(missing.upper[0], '');
});

test('direct double and triple shortcuts create blank templates, without reusing an old calculation', () => {
  const double = integralEditor.makeIntegralShortcut('iint', 'xy', params);
  const triple = integralEditor.makeIntegralShortcut('iiint', double, params);

  assert.deepEqual(plain(extract(double).bounds), [
    { variable: 'x', lower: '#?', upper: '#?' },
    { variable: 'y', lower: '#?', upper: '#?' },
  ]);
  assert.deepEqual(plain(extract(triple).bounds), [
    { variable: 'x', lower: '#?', upper: '#?' },
    { variable: 'y', lower: '#?', upper: '#?' },
    { variable: 'z', lower: '#?', upper: '#?' },
  ]);
  assert.equal(extract(triple).expression, '#?');
});

test('MathLive placeholders and empty groups produce friendly errors', () => {
  assert.throws(() => convert('\\frac{1}{\\placeholder{}}'), /fração/i);
  assert.throws(() => convert('x^{\\placeholder{}}'), /expoente/i);
  assert.throws(() => convert('\\frac{1}{}'), /denominador/i);
  assert.throws(() => convert('x^{}'), /expoente/i);
});

test('literal zero denominators rejected without cancelling symbolic domain restrictions', () => {
  for (const input of ['1/0', '\\frac{1}{0}', 'x/(0.00)']) {
    assert.throws(() => convert(input), /Divisão por zero/);
  }
  assert.equal(convert('\\frac{x^2-1}{x-1}'), '(((x)**2-1))/((x-1))');
  assert.equal(convert('x/\\frac{1}{2}'), '(x/((1)/(2)))');
});

test('blank field validation identifies the point, bound and component', () => {
  assert.throws(() => buildPayload('limit', { ...params, point: '' }), /ponto de aproximação/);
  assert.throws(
    () => buildPayload('integrate', { ...params, mode: 'definite', upper: [''] }),
    /limite superior/
  );
  assert.throws(
    () =>
      buildPayload('vector', {
        ...params,
        vectorOperation: 'divergence',
        components: ['x', ''],
      }),
    /componente Q/
  );
});

test('formats backend tuple as row and column without splitting nested commas', () => {
  const forms = vectorDisplay.vectorPresentations(
    '\\left( 2 x + y z, \\  x z + 2 y, \\  x y + 2 z\\right)',
    [3]
  );
  assert.equal(forms.column, '\\begin{pmatrix}2 x + y z\\\\x z + 2 y\\\\x y + 2 z\\end{pmatrix}');

  const nested = vectorDisplay.vectorPresentations('\\left(f\\left(x,y\\right),\\; z\\right)', [2]);
  assert.equal(nested.row, '\\left(f\\left(x,y\\right),\\;z\\right)');
});

test('formats backend column matrix, preserving Hessian-like matrices unmodified', () => {
  const latex = '\\left[\\begin{matrix}2 x\\\\2 y\\end{matrix}\\right]';
  assert.equal(vectorDisplay.vectorPresentations(latex, [2]).row, '\\left(2 x,\\;2 y\\right)');
  assert.equal(
    vectorDisplay.vectorPresentations('\\begin{matrix}1 & 2\\\\3 & 4\\end{matrix}', [2, 2]),
    null
  );
  assert.equal(vectorDisplay.vectorPresentations('\\left(1,2\\right)', [3]), null);
});

test('compact integral notation syncs dimension but does not invent region bounds', () => {
  const expression = '\\iint_D xy\\,dx\\,dy';
  const explicit = extract(expression);
  const synced = integralEditor.syncIntegralParams(params, explicit);
  assert.equal(synced.mode, 'multiple');
  assert.equal(synced.dimension, 2);
  assert.deepEqual(plain(synced.lower.slice(0, 2)), ['', '']);
  assert.throws(
    () => buildPayload('integrate', { ...params, expression }),
    /limites de cada integral/
  );
});

test('structured mode changes keep existing variables and choose distinct new ones', () => {
  const double = integralEditor.integralModeParams({ ...params, variable: 'y' }, 'double');
  assert.equal(double.variables[0], 'y');
  assert.equal(new Set(double.variables).size, 3);

  const triple = integralEditor.integralModeParams({ ...params, ...double }, 'triple');
  assert.equal(triple.dimension, 3);
  assert.equal(new Set(triple.variables).size, 3);
  assert.deepEqual(plain(triple.variables.slice(0, 2)), plain(double.variables.slice(0, 2)));
});

test('new defined shortcut after a triple calculation resets all previous limits and integrand', () => {
  const previous = {
    ...params,
    mode: 'multiple',
    dimension: 3,
    variables: ['u', 'v', 'w'],
    lower: ['2', '3', '4'],
    upper: ['5', '6', '7'],
  };
  const completed = '\\int_4^7\\int_3^6\\int_2^5 uvw du dv dw';
  const fresh = integralEditor.makeIntegralShortcut('defint', completed, previous, false);
  assert.equal(fresh, '\\int_{#?}^{#?} #?\\,dx');

  const synced = integralEditor.syncIntegralParams(
    integralEditor.resetIntegralDraft(previous),
    extract(fresh)
  );
  assert.equal(synced.mode, 'definite');
  assert.deepEqual(plain(synced.variables), ['x', 'y', 'z']);
  assert.deepEqual(plain(synced.lower), ['', '', '']);
  assert.deepEqual(plain(synced.upper), ['', '', '']);

  const double = integralEditor.makeIntegralShortcut('defint', fresh, synced, true);
  const triple = integralEditor.makeIntegralShortcut('defint', double, synced, true);
  assert.equal(extract(double).bounds.length, 2);
  assert.equal(extract(triple).bounds.length, 3);
  assert.equal(integralEditor.makeIntegralShortcut('defint', triple, synced, false), fresh);
});

test('promoting a current draft keeps only its own entered values and leaves the new integral blank', () => {
  const draft = '\\int_2^5 x^3\\,dx';
  const next = extract(integralEditor.makeIntegralShortcut('defint', draft, params, true));
  assert.equal(next.expression, 'x^3');
  assert.deepEqual(plain(next.bounds), [
    { variable: 'x', lower: '2', upper: '5' },
    { variable: 'y', lower: '#?', upper: '#?' },
  ]);
});

test('continues the shortcut cycle with an empty MathLive integrand', () => {
  const current = '\\int_{}^{}\\,dx';
  const draft = { ...integralEditor.resetIntegralDraft(params), mode: 'definite' };
  const next = extract(integralEditor.makeIntegralShortcut('defint', current, draft, true));
  assert.equal(next.bounds.length, 2);
  assert.equal(next.expression, '#?');
});

test('MathLive fraction tokens distinguish a zero denominator from a missing denominator', () => {
  for (const input of [
    '\\frac10',
    '\\frac{1}0',
    '\\frac1{0}',
    '\\frac{1}{0}',
    '\\dfrac10',
    '\\tfrac10',
    '0/0',
    'x/(-0)',
  ]) {
    assert.throws(() => convert(input), /Divisão por zero/, input);
  }
  for (const input of ['\\frac1', '\\frac{1}{}', '\\frac{1}{\\placeholder{}}']) {
    assert.throws(() => convert(input), /fração/i, input);
  }
  assert.equal(convert('\\frac12'), '1/2');
  assert.equal(convert('\\frac{10}{2}'), '(10)/(2)');
});

test('converts LaTeX theta and phi commands to polar/spherical variables', () => {
  assert.equal(convert('1+\\cos(2\\theta)'), '(1+cos((2*theta)))');
  assert.equal(convert('\\sin(\\phi)+\\theta'), '(sin((phi))+theta)');
});