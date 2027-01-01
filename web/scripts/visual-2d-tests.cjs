/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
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
const discontinuityModule = loadTsModule('src/lib/visual/discontinuity.ts');
const visualIndexMock = {
  shouldBreakSegment2D: discontinuityModule.shouldBreakSegment2D,
};

const viewportMath = loadTsModule('src/components/visual-2d/viewport-math.ts');
const normalizeCartesian = loadTsModule('src/components/visual-2d/normalize-cartesian.ts');
const samplingModule = loadTsModule('src/components/visual-2d/sampling.ts', {
  '@/lib/visual': visualIndexMock,
  './viewport-math': viewportMath,
});

test('preserves 1:1 mathematical aspect ratio and maps world <-> screen accurately', () => {
  const raw = { xMin: -8, xMax: 8, yMin: -5, yMax: 5 };
  const normalized = viewportMath.normalizeAspectBounds(raw, 800, 400);
  const xSpan = normalized.xMax - normalized.xMin;
  const ySpan = normalized.yMax - normalized.yMin;
  assert.ok(Math.abs(xSpan / 800 - ySpan / 400) < 1e-12);

  const pt = { x: 2.5, y: -1.25 };
  const screen = viewportMath.worldToScreen(pt.x, pt.y, normalized, 800, 400);
  const roundTrip = viewportMath.screenToWorld(screen.sx, screen.sy, normalized, 800, 400);
  assert.ok(Math.abs(roundTrip.x - pt.x) < 1e-10);
  assert.ok(Math.abs(roundTrip.y - pt.y) < 1e-10);
});

test('zooms centered on anchor point and clamps extreme viewport spans', () => {
  const bounds = { xMin: -10, xMax: 10, yMin: -5, yMax: 5 };
  const anchor = { x: 4, y: 2 };
  const beforeScreen = viewportMath.worldToScreen(anchor.x, anchor.y, bounds, 800, 400);
  const zoomed = viewportMath.zoomBoundsAt(bounds, 0.5, anchor.x, anchor.y);
  const afterScreen = viewportMath.worldToScreen(anchor.x, anchor.y, zoomed, 800, 400);

  assert.ok(Math.abs(beforeScreen.sx - afterScreen.sx) < 1e-9);
  assert.ok(Math.abs(beforeScreen.sy - afterScreen.sy) < 1e-9);
  assert.equal(zoomed.xMax - zoomed.xMin, 10);

  const clampedIn = viewportMath.zoomBoundsAt(bounds, 1e-12, 0, 0);
  assert.ok(clampedIn.xMax - clampedIn.xMin >= viewportMath.MIN_VIEWPORT_SPAN);
});

test('computes nice adaptive grid steps in 1-2-5 family and formats ticks', () => {
  assert.equal(viewportMath.computeNiceStep(16, 8), 2);
  assert.equal(viewportMath.computeNiceStep(80, 8), 10);
  assert.equal(viewportMath.computeNiceStep(4, 8), 0.5);
  assert.equal(viewportMath.formatTickLabel(1e-12, 1), '0');
  assert.equal(viewportMath.formatTickLabel(-2.5, 0.5), '-2.5');
});

test('samples Cartesian curves and splits segments at singularities and invalid domains', () => {
  const inv = compilerModule.compileLatexScalar('\\frac{1}{x}');
  assert.equal(inv.ok, true);
  const invSegments = samplingModule.sampleCartesianCurve(
    inv.evaluate,
    { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
    201,
  );
  // 201 amostras garante x=0 exatamente no meio, além do salto -/+ em torno do polo
  assert.ok(invSegments.length >= 2, '1/x must split across x=0');

  const sqrtFn = compilerModule.compileLatexScalar('\\sqrt{x}');
  assert.equal(sqrtFn.ok, true);
  const sqrtSegments = samplingModule.sampleCartesianCurve(
    sqrtFn.evaluate,
    { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
    100,
  );
  assert.equal(sqrtSegments.length, 1);
  assert.ok(sqrtSegments[0].every((pt) => pt.x >= 0 && Number.isFinite(pt.y)));
});

test('normalizes explicit Cartesian assignments and rejects implicit equations clearly', () => {
  for (const [input, expected] of [
    ['\\sin(x)', '\\sin(x)'],
    ['y = \\sin(x)', '\\sin(x)'],
    ['f(x) = x^2 + 1', 'x^2 + 1'],
    ['g\\left(x\\right) = \\cos(x)', '\\cos(x)'],
    ['y = a\\sin(x)', 'a\\sin(x)'],
  ]) {
    const res = normalizeCartesian.normalizeCartesianInput(input);
    assert.equal(res.ok, true, `Expected ${input} to succeed`);
    assert.equal(res.expressionLatex, expected);
  }

  for (const invalid of [
    'x^2 + y^2 = 1',
    'y^2 = x',
    'x = y',
    'y = x = 1',
    'y =',
    'f(t) = t^2',
  ]) {
    const res = normalizeCartesian.normalizeCartesianInput(invalid);
    assert.equal(res.ok, false, `Expected ${invalid} to be rejected`);
  }
});
