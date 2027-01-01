/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');
const vm = require('node:vm');

function loadTsModule(relPath, mocks = {}) {
  const source = fs.readFileSync(relPath, 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(
    `(function(exports,require,module){${js}\n})(mod.exports,customRequire,mod)`,
    {
      mod,
      TextEncoder,
      TextDecoder,
      btoa,
      atob,
      customRequire: (name) => (Object.hasOwn(mocks, name) ? mocks[name] : require(name)),
    },
  );
  return mod.exports;
}

const latexParser = loadTsModule('src/lib/calculator/latex-parser.ts');
const astModule = loadTsModule('src/lib/math-eval/ast.ts');
const compilerModule = loadTsModule('src/lib/math-eval/compiler.ts', {
  '@/lib/calculator/latex-parser': latexParser,
  './ast': astModule,
});
const numericalModule = loadTsModule('src/lib/math-eval/numerical.ts');
const sceneSchemaModule = loadTsModule('src/lib/visual/scene-schema.ts');
const qualityModule = loadTsModule('src/lib/visual/quality.ts');
const discontinuityModule = loadTsModule('src/lib/visual/discontinuity.ts');

test('ast and compiler contain no eval or new Function', () => {
  const astSrc = fs.readFileSync('src/lib/math-eval/ast.ts', 'utf8');
  const compilerSrc = fs.readFileSync('src/lib/math-eval/compiler.ts', 'utf8');
  for (const src of [astSrc, compilerSrc]) {
    assert.equal(/\beval\s*\(/.test(src), false);
    assert.equal(/\bnew\s+Function\b/.test(src), false);
  }
});

test('evaluates precedence, right-associative powers, constants, and implicit multiplication', () => {
  const negSquare = compilerModule.compileLatexScalar('-x^2');
  assert.equal(negSquare.ok, true);
  assert.equal(negSquare.evaluate({ x: 3 }), -9);

  const rightAssoc = compilerModule.compileLatexScalar('2^3^2');
  assert.equal(rightAssoc.ok, true);
  assert.equal(rightAssoc.evaluate({}), 512);

  const trig = compilerModule.compileLatexScalar('2\\sin(\\pi x) + e^0');
  assert.equal(trig.ok, true);
  assert.ok(Math.abs(trig.evaluate({ x: 0.5 }) - 3) < 1e-12);
});

test('supports parametric, polar, multivariable, and vector expressions', () => {
  const polar = compilerModule.compileLatexScalar('1 + \\cos(2\\theta) + \\sin(\\phi)');
  assert.equal(polar.ok, true);
  assert.deepEqual([...polar.variables], ['phi', 'theta']);
  assert.ok(Math.abs(polar.evaluate({ theta: 0, phi: Math.PI / 2 }) - 3) < 1e-12);

  const surface = compilerModule.compileLatexScalar('x^2 - y^2 + a t');
  assert.equal(surface.ok, true);
  assert.deepEqual([...surface.variables], ['a', 't', 'x', 'y']);
  assert.equal(surface.evaluate({ x: 3, y: 2, a: 4, t: 0.5 }), 7);

  const vec = compilerModule.compileLatexVector('(-y, x, z)', 3);
  assert.equal(vec.ok, true);
  assert.deepEqual([...vec.evaluate({ x: 1, y: 2, z: 5 })], [-2, 1, 5]);
});

test('handles division by zero, NaN, Infinity, and out-of-domain values safely', () => {
  const inv = compilerModule.compileLatexScalar('\\frac{1}{x}');
  assert.equal(inv.ok, true);
  assert.equal(inv.evaluate({ x: 0 }), Infinity);

  const root = compilerModule.compileLatexScalar('\\sqrt{x}');
  assert.equal(root.ok, true);
  assert.ok(Number.isNaN(root.evaluate({ x: -1 })));
  assert.equal(root.evaluate({ x: 9 }), 3);

  const lnExpr = compilerModule.compileLatexScalar('\\ln(x)');
  assert.equal(lnExpr.ok, true);
  assert.ok(Number.isNaN(lnExpr.evaluate({ x: -2 })));
  assert.equal(lnExpr.evaluate({ x: 0 }), -Infinity);

  const asinExpr = compilerModule.compileLatexScalar('\\arcsin(x)');
  assert.equal(asinExpr.ok, true);
  assert.ok(Number.isNaN(asinExpr.evaluate({ x: 1.5 })));

  const logBase = compilerModule.compileLatexScalar('\\log_2(8)');
  assert.equal(logBase.ok, true);
  assert.ok(Math.abs(logBase.evaluate({}) - 3) < 1e-12);
});

test('enforces AST node and depth limits', () => {
  const deep = '('.repeat(40) + 'x' + ')'.repeat(40);
  const res = compilerModule.compileAsciiScalar(deep);
  assert.equal(res.ok, false);

  const many = Array.from({ length: 70 }, () => 'x').join('+');
  const manyRes = compilerModule.compileAsciiScalar(many);
  assert.equal(manyRes.ok, false);
});

test('computes numerical derivative, gradient, divergence, and curl', () => {
  const fn = compilerModule.compileLatexScalar('x^2 y + \\sin(x)');
  assert.equal(fn.ok, true);
  const grad = numericalModule.numericalGradient(fn.evaluate, ['x', 'y'], { x: 0, y: 2 });
  // df/dx = 2xy + cos(x) = 1, df/dy = x^2 = 0
  assert.ok(Math.abs(grad[0] - 1) < 1e-7);
  assert.ok(Math.abs(grad[1] - 0) < 1e-7);

  const p = compilerModule.compileLatexScalar('x^2');
  const q = compilerModule.compileLatexScalar('y^3');
  const div = numericalModule.numericalDivergence2D(p.evaluate, q.evaluate, { x: 2, y: -1 });
  // 2x + 3y^2 = 4 + 3 = 7
  assert.ok(Math.abs(div - 7) < 1e-6);

  const pRot = compilerModule.compileLatexScalar('-y');
  const qRot = compilerModule.compileLatexScalar('x');
  const curlZ = numericalModule.numericalCurl2D(pRot.evaluate, qRot.evaluate, { x: 1, y: 2 });
  assert.ok(Math.abs(curlZ - 2) < 1e-7);
});

test('numeric parity with SymPy for supported operations, constants, and domains', () => {
  const cases = [
    { latex: '-x^2 + 3x - 1', scope: { x: 2.5 }, expected: 0.25 },
    { latex: '2^3^2', scope: {}, expected: 512 },
    { latex: '\\frac{\\sin(x)}{x}', scope: { x: 0.5 }, expected: Math.sin(0.5) / 0.5 },
    { latex: '\\cos(2\\theta) + \\tan(\\theta)', scope: { theta: 0.4 }, expected: Math.cos(0.8) + Math.tan(0.4) },
    { latex: '\\ln(e^2) + \\log_2(16)', scope: {}, expected: 6 },
    { latex: '\\sinh(x) - \\cosh(x)', scope: { x: 1.2 }, expected: -Math.exp(-1.2) },
    { latex: '|x - 5| + \\sqrt{x}', scope: { x: 4 }, expected: 3 },
    { latex: '\\arctan(x) + \\arcsin(0.5)', scope: { x: 1 }, expected: Math.PI / 4 + Math.PI / 6 },
  ];

  for (const item of cases) {
    const compiled = compilerModule.compileLatexScalar(item.latex);
    assert.equal(compiled.ok, true, `Failed to compile ${item.latex}`);
    const val = compiled.evaluate(item.scope);
    assert.ok(Math.abs(val - item.expected) < 1e-11, `Mismatch for ${item.latex}: ${val} vs ${item.expected}`);
  }

  // Live SymPy cross-check when math-engine/.venv313 is present
  const pyExe = path.resolve('..', 'math-engine', '.venv313', 'Scripts', 'python.exe');
  if (fs.existsSync(pyExe)) {
    const payload = cases.map((c) => ({
      ascii: latexParser.latexToExpression(c.latex),
      scope: c.scope,
    }));
    const pyScript = [
      'import json, sys',
      'sys.path.insert(0, ".")',
      'import sympy as sp',
      'from app.safe_parser import parse_expression',
      'data = json.loads(sys.stdin.read())',
      'out = []',
      'for item in data:',
      '    expr = parse_expression(item["ascii"], allow_vector=False)',
      '    subs = {sp.Symbol(k, real=True): float(v) for k, v in item["scope"].items()}',
      '    out.append(float(expr.subs(subs).evalf()))',
      'print(json.dumps(out))',
    ].join('\n');
    const stdout = execFileSync(pyExe, ['-c', pyScript], {
      cwd: path.resolve('..', 'math-engine'),
      input: JSON.stringify(payload),
      encoding: 'utf8',
    });
    const sympyValues = JSON.parse(stdout);
    cases.forEach((item, idx) => {
      const jsVal = compilerModule.compileLatexScalar(item.latex).evaluate(item.scope);
      assert.ok(
        Math.abs(jsVal - sympyValues[idx]) < 1e-11,
        `SymPy parity mismatch for ${item.latex}: JS=${jsVal}, SymPy=${sympyValues[idx]}`,
      );
    });
  }
});

test('validates versioned GraphScene contracts and URL serialization limits', () => {
  const scene = {
    version: 1,
    mode: 'G2D',
    title: 'Seno e Parábola',
    viewport2d: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
    layers: [
      { id: 'f1', kind: 'cartesian2d', latex: 'a\\sin(x)', color: '#b64d78', visible: true },
    ],
    sliders: [{ name: 'a', value: 1, min: -5, max: 5, step: 0.1 }],
  };

  const encoded = sceneSchemaModule.encodeSceneToParam(scene);
  const decoded = sceneSchemaModule.decodeSceneFromParam(encoded);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.scene.version, 1);
  assert.equal(decoded.scene.layers[0].latex, 'a\\sin(x)');

  const invalid = sceneSchemaModule.decodeSceneFromParam('not!valid!base64');
  assert.equal(invalid.ok, false);

  const oversized = 'A'.repeat(5000);
  assert.equal(sceneSchemaModule.decodeSceneFromParam(oversized).ok, false);
});

test('discontinuity and quality helpers detect poles and adapt budgets', () => {
  // Pole like 1/x crossing from -100 to +100
  assert.equal(discontinuityModule.shouldBreakSegment2D(-100, 100, 10), true);
  // Smooth step
  assert.equal(discontinuityModule.shouldBreakSegment2D(0.5, 0.6, 10), false);
  // Non-finite
  assert.equal(discontinuityModule.shouldBreakSegment2D(1, NaN, 10), true);

  assert.equal(discontinuityModule.isValidSurfaceTriangle(1, 1.2, 1.1, 5), true);
  assert.equal(discontinuityModule.isValidSurfaceTriangle(1, NaN, 1.1, 5), false);
  assert.equal(discontinuityModule.isValidSurfaceTriangle(0, 50, 0, 5), false);

  assert.equal(qualityModule.recommendVisualQuality({ prefersReducedMotion: true }), 'low');
  assert.equal(qualityModule.recommendVisualQuality({ viewportWidth: 390 }), 'low');
  assert.equal(qualityModule.recommendVisualQuality({ viewportWidth: 1600, deviceMemoryGb: 16 }), 'high');
});
