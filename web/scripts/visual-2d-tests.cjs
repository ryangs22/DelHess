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
const visualIndexForStudio = {
  MAX_SCENE_LAYERS: 8,
  MAX_SCENE_SLIDERS: 6,
  shouldBreakSegment2D: discontinuityModule.shouldBreakSegment2D,
};
const studioState = loadTsModule('src/components/visual-2d/studio-state.ts', {
  '@/lib/math-eval': compilerModule,
  '@/lib/visual': visualIndexForStudio,
  './normalize-cartesian': normalizeCartesian,
});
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

test('manages up to 8 layers with unique names, colors, duplication, and isolated errors', () => {
  const layers = [];
  for (let i = 0; i < 8; i++) {
    const created = studioState.createCartesianLayer(layers, { latex: `x + ${i}` });
    assert.ok(created, `Should create layer ${i + 1}`);
    layers.push(created);
  }
  assert.equal(layers[0].label, 'f(x)');
  assert.equal(layers[1].label, 'g(x)');
  assert.equal(layers[2].label, 'h(x)');
  assert.equal(new Set(layers.map((l) => l.color)).size, 8);

  // Respects MAX_SCENE_LAYERS = 8
  assert.equal(studioState.createCartesianLayer(layers, { latex: 'x' }), null);
  assert.equal(studioState.duplicateCartesianLayer(layers, layers[0].id), null);

  // Isolated error on one invalid layer does not break valid layers
  const mixed = [
    { ...layers[0], latex: 'x^2' },
    { ...layers[1], latex: 'x^2 + y^2 = 1' },
    { ...layers[2], latex: 'y = \\sin(x)' },
  ];
  const compiled = mixed.map((l) => studioState.compileCartesianLayer(l));
  assert.equal(compiled[0].ok, true);
  assert.equal(compiled[1].ok, false);
  assert.equal(compiled[2].ok, true);
});

test('syncs shared dynamic parameters up to 6 sliders and excludes x, y, constants, and functions', () => {
  const l1 = studioState.createCartesianLayer([], { latex: 'a\\sin(b x) + \\pi' });
  const l2 = studioState.createCartesianLayer([l1], { latex: 'a x^2 + c x + k' });
  const compiled = [studioState.compileCartesianLayer(l1), studioState.compileCartesianLayer(l2)];

  const { sliders, overflowNames } = studioState.syncDynamicSliders(compiled, [
    { name: 'a', value: 2.5, min: -10, max: 10, step: 0.5 },
  ]);
  assert.deepEqual(
    [...sliders.map((s) => s.name)],
    ['a', 'b', 'c', 'k'],
  );
  // Preserves existing slider configuration for 'a'
  assert.equal(sliders[0].value, 2.5);
  assert.equal(sliders[0].max, 10);
  assert.equal(overflowNames.length, 0);

  // Overflow beyond 6 sliders
  const manyParams = studioState.createCartesianLayer([], { latex: 'a+b+c+d+k+m+n+p' });
  const overflowed = studioState.syncDynamicSliders(
    [studioState.compileCartesianLayer(manyParams)],
    [],
  );
  assert.equal(overflowed.sliders.length, 6);
  assert.deepEqual([...overflowed.overflowNames], ['n', 'p']);
});

test('inspects nearest valid curve point and ignores out-of-domain or distant curves', () => {
  const f = compilerModule.compileLatexScalar('a x^2');
  const g = compilerModule.compileLatexScalar('\\sqrt{x}');
  const curves = [
    { id: 'f', label: 'f(x)', color: '#b64d78', evaluator: f.evaluate },
    { id: 'g', label: 'g(x)', color: '#047857', evaluator: g.evaluate },
  ];

  // Near g(4) = 2 while f(4) = 16 (a=1)
  const hit = studioState.findNearestCurvePoint(curves, 4, 2.05, 50, { a: 1 }, 28);
  assert.ok(hit);
  assert.equal(hit.curveId, 'g');
  assert.equal(hit.y, 2);

  // At x = -4, sqrt(x) is NaN so only f(-4) = 16 is finite; cursor at y = 0 is too far
  const miss = studioState.findNearestCurvePoint(curves, -4, 0, 50, { a: 1 }, 28);
  assert.equal(miss, null);
});
