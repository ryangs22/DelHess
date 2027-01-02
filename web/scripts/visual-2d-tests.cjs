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
const graphConstants = loadTsModule('src/components/visual-2d/graph-constants.ts', {
  '@/lib/math-eval': compilerModule,
});
const studioState = loadTsModule('src/components/visual-2d/studio-state.ts', {
  '@/lib/math-eval': compilerModule,
  '@/lib/visual': visualIndexForStudio,
  './normalize-cartesian': normalizeCartesian,
  './graph-constants': graphConstants,
});
const samplingModule = loadTsModule('src/components/visual-2d/sampling.ts', {
  '@/lib/visual': visualIndexMock,
  './viewport-math': viewportMath,
});
const marchingSquares = loadTsModule('src/components/visual-2d/marching-squares.ts');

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

test('samples parametric circle, ellipse, Lissajous, and cycloid accurately', () => {
  const bounds = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

  const cx = compilerModule.compileLatexScalar('2\\cos(t)').evaluate;
  const cy = compilerModule.compileLatexScalar('2\\sin(t)').evaluate;
  const circle = samplingModule.sampleParametricCurve(cx, cy, 0, Math.PI * 2, 120, bounds);
  assert.equal(circle.length, 1);
  assert.ok(circle[0].every((p) => Math.abs(Math.hypot(p.x, p.y) - 2) < 1e-9));

  const ex = compilerModule.compileLatexScalar('3\\cos(t)').evaluate;
  const ey = compilerModule.compileLatexScalar('2\\sin(t)').evaluate;
  const ellipse = samplingModule.sampleParametricCurve(ex, ey, 0, Math.PI * 2, 120, bounds);
  assert.ok(ellipse[0].every((p) => Math.abs((p.x * p.x) / 9 + (p.y * p.y) / 4 - 1) < 1e-9));

  const lx = compilerModule.compileLatexScalar('\\sin(3t)').evaluate;
  const ly = compilerModule.compileLatexScalar('\\sin(2t)').evaluate;
  const lissajous = samplingModule.sampleParametricCurve(lx, ly, 0, Math.PI * 2, 180, bounds);
  assert.equal(lissajous.length, 1);

  const cycX = compilerModule.compileLatexScalar('t-\\sin(t)').evaluate;
  const cycY = compilerModule.compileLatexScalar('1-\\cos(t)').evaluate;
  const cycloid = samplingModule.sampleParametricCurve(cycX, cycY, 0, Math.PI * 2, 120, bounds);
  assert.equal(cycloid.length, 1);
  assert.ok(cycloid[0].every((p) => p.y >= -1e-9 && p.y <= 2 + 1e-9));
});

test('samples polar rose, cardioid, Archimedes spiral, and negative radii', () => {
  const bounds = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

  const roseFn = compilerModule.compileLatexScalar('2\\cos(3\\theta)').evaluate;
  const rose = samplingModule.samplePolarCurve(roseFn, 0, Math.PI * 2, 180, bounds);
  assert.equal(rose.length, 1);

  const cardFn = compilerModule.compileLatexScalar('1+\\cos(\\theta)').evaluate;
  const card = samplingModule.samplePolarCurve(cardFn, 0, Math.PI * 2, 180, bounds);
  assert.equal(card.length, 1);
  assert.ok(Math.abs(card[0][0].x - 2) < 1e-9);

  const spiralFn = compilerModule.compileLatexScalar('0.5\\theta').evaluate;
  const spiral = samplingModule.samplePolarCurve(spiralFn, 0, Math.PI * 4, 180, bounds);
  assert.equal(spiral.length, 1);
  assert.ok(spiral[0][spiral[0].length - 1].r > spiral[0][0].r);

  const limaconFn = compilerModule.compileLatexScalar('1+2\\cos(\\theta)').evaluate;
  const limacon = samplingModule.samplePolarCurve(limaconFn, Math.PI, Math.PI + 0.1, 24, bounds);
  assert.ok(Math.abs(limacon[0][0].r - (-1)) < 1e-9);
  assert.ok(Math.abs(limacon[0][0].x - 1) < 1e-9);
});

test('computes Marching Squares for level curves, saddle xy, implicit circle, and invalid domains', () => {
  const bounds = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };

  const paraboloid = compilerModule.compileLatexScalar('x^2 + y^2').evaluate;
  const levels = marchingSquares.computeMarchingSquares(paraboloid, bounds, 48, [1, 4, 9]);
  assert.equal(levels.length, 3);
  for (const res of levels) {
    assert.ok(res.segments.length > 10, `Level ${res.level} should produce segments`);
    for (const [p1, p2] of res.segments) {
      assert.ok(Math.abs(p1.x * p1.x + p1.y * p1.y - res.level) < 0.2);
      assert.ok(Math.abs(p2.x * p2.x + p2.y * p2.y - res.level) < 0.2);
    }
  }

  const saddle = compilerModule.compileLatexScalar('x y').evaluate;
  const saddleRes = marchingSquares.computeMarchingSquares(saddle, bounds, 48, [-1, 1]);
  assert.ok(saddleRes[0].segments.length > 10);
  assert.ok(saddleRes[1].segments.length > 10);

  const implicitLayer = {
    id: 'imp-1',
    kind: 'implicit2d',
    label: 'Eq. 1',
    latex: 'x^2 + y^2 = 9',
    color: '#b64d78',
    lineWidth: 2,
    lineStyle: 'solid',
    visible: true,
  };
  const compiledImplicit = studioState.compileStudioLayer(implicitLayer);
  assert.equal(compiledImplicit.ok, true);
  const circleSegs = marchingSquares.computeMarchingSquares(
    compiledImplicit.evaluator,
    bounds,
    48,
    compiledImplicit.levels,
  );
  assert.ok(circleSegs[0].segments.length > 20);

  const logLayer = compilerModule.compileLatexScalar('\\ln(x) - y').evaluate;
  const logSegs = marchingSquares.computeMarchingSquares(logLayer, bounds, 40, [0]);
  assert.ok(logSegs[0].segments.length > 0);
  for (const [p1, p2] of logSegs[0].segments) {
    assert.ok(p1.x > 0 && p2.x > 0 && Number.isFinite(p1.y) && Number.isFinite(p2.y));
  }
});

test('coexists all layer types, isolates errors, and shares sliders without treating t or theta as parameters', () => {
  const layers = [
    studioState.createLayerOfKind([], 'cartesian2d'),
    studioState.createLayerOfKind([], 'parametric2d'),
    studioState.createLayerOfKind([], 'polar2d'),
    studioState.createLayerOfKind([], 'contour2d'),
    studioState.createLayerOfKind([], 'implicit2d'),
  ];
  layers[0].latex = 'a x';
  layers[1].xLatex = 'a\\cos(t)';
  layers[2].rLatex = 'k\\cos(3\\theta)';
  layers[3].levelsText = 'invalid-level';

  const compiled = layers.map((l) => studioState.compileStudioLayer(l));
  assert.equal(compiled[0].ok, true);
  assert.equal(compiled[1].ok, true);
  assert.equal(compiled[2].ok, true);
  assert.equal(compiled[3].ok, false);
  assert.equal(compiled[4].ok, true);

  const { sliders } = studioState.syncDynamicSliders(compiled, []);
  assert.deepEqual([...sliders.map((s) => s.name)], ['a', 'k']);
});

test('accepts exact constant expressions in ranges and real level lists', () => {
  for (const [input, expected] of [
    ['2π', 2 * Math.PI], ['2pi', 2 * Math.PI], ['pi/2', Math.PI / 2],
    ['\\frac{\\pi}{4}', Math.PI / 4], ['-1,25', -1.25], ['1e-7', 1e-7],
    ['sqrt(2)', Math.sqrt(2)], ['e', Math.E],
  ]) {
    const parsed = graphConstants.parseGraphConstant(input);
    assert.equal(parsed.ok, true, input);
    assert.ok(Math.abs(parsed.value - expected) < 1e-12);
    const roundtrip = graphConstants.parseGraphConstant(graphConstants.formatGraphConstant(parsed.value));
    assert.ok(roundtrip.ok && Math.abs(roundtrip.value - expected) < 1e-12);
  }
  for (const input of ['', 'x', 'a+1', '1/0', 'sqrt(-1)', '1e999']) {
    assert.equal(graphConstants.parseGraphConstant(input).ok, false, input);
  }
  assert.deepEqual([...studioState.parseLevelsInput('0,5; -2; pi; 0,5').levels], [0.5, -2, Math.PI]);
  assert.deepEqual([...studioState.parseLevelsInput('1, 4, 9').levels], [1, 4, 9]);
  assert.equal(studioState.parseLevelsInput('1; x').ok, false);
  assert.equal(studioState.createLayerOfKind([], 'polar2d').thetaMax, 2 * Math.PI);
});

test('normalizes explicit parametric, polar and level assignments and rejects unbound coordinates', () => {
  const p = studioState.createLayerOfKind([], 'parametric2d');
  const r = studioState.createLayerOfKind([], 'polar2d');
  const c = studioState.createLayerOfKind([], 'contour2d');
  const pResult = studioState.compileStudioLayer({ ...p, xLatex: 'x(t)=a t', yLatex: 'y(t)=t^2' });
  assert.ok(pResult.ok);
  assert.equal(pResult.xEvaluator({ a: 2, t: 3 }), 6);
  assert.equal(pResult.yEvaluator({ t: 3 }), 9);
  assert.equal(studioState.compileStudioLayer({ ...p, xLatex: 'x+t' }).ok, false);
  assert.equal(studioState.compileStudioLayer({ ...p, tMin: 2, tMax: 1 }).ok, false);
  const rResult = studioState.compileStudioLayer({ ...r, rLatex: 'r(\\theta)=k\\cos(\\theta)' });
  assert.ok(rResult.ok);
  assert.equal(rResult.rEvaluator({ k: 2, theta: 0 }), 2);
  assert.equal(studioState.compileStudioLayer({ ...r, rLatex: 'x+\\theta' }).ok, false);
  const cResult = studioState.compileStudioLayer({ ...c, latex: 'F(x,y)=a x^2+y^2', levelsText: '1;2' });
  assert.ok(cResult.ok);
  assert.equal(cResult.evaluator({ a: 2, x: 1, y: 1 }), 3);
  assert.equal(studioState.compileStudioLayer({ ...c, latex: 'x^2+y^2=9' }).ok, false);
  assert.equal(normalizeCartesian.normalizeCartesianInput('p(x)=x').ok, true);
  assert.equal(normalizeCartesian.normalizeCartesianInput('f_{2}(x)=x').ok, true);
  const synced = studioState.syncDynamicSliders([pResult, rResult, cResult], []);
  assert.deepEqual([...synced.sliders.map(s => s.name)], ['a', 'k']);
});

test('does not draw a false zero contour through an unsampled pole and preserves scaled levels', () => {
  const bounds = { xMin: -3.2, xMax: 4, yMin: -4, yMax: 4 };
  const pole = marchingSquares.computeMarchingSquares(({ x }) => 1/x, bounds, 48, [0]);
  assert.equal(pole[0].segments.length, 0);
  const nearVertex = marchingSquares.computeMarchingSquares(({ x }) => 1/(x - 1e-8), { xMin: -4, xMax: 4, yMin: -4, yMax: 4 }, 48, [0]);
  assert.equal(nearVertex[0].segments.length, 0);
  for (const factor of [1e-12, 1, 1e8]) {
    const result = marchingSquares.computeMarchingSquares(({ x, y }) => factor * (x*x + y*y), bounds, 48, [factor * 4]);
    assert.ok(result[0].segments.length > 20, `scale ${factor}`);
    for (const pair of result[0].segments) for (const point of pair) {
      assert.ok(Math.abs(point.x * point.x + point.y * point.y - 4) < .08);
    }
  }
});

test('refines parametric and polar curves within a bounded budget and splits at poles', () => {
  const bounds = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };
  const segments = samplingModule.sampleParametricCurve(s => s.t, s => 1 / s.t, -1, 1, 25, bounds);
  assert.ok(segments.length >= 2);
  assert.ok(segments.every(segment => !(segment.some(p => p.param < 0) && segment.some(p => p.param > 0))));
  let evaluations = 0;
  const curve = samplingModule.samplePolarCurve(s => { evaluations++; return Math.sin(30 * s.theta); }, 0, 2 * Math.PI, 40, bounds);
  assert.ok(curve.flat().length > 40);
  assert.ok(evaluations <= 5 * 40 + 2);
  // Coordenadas grandes não são, por si só, assíntotas.
  const translated = samplingModule.sampleParametricCurve(s => 1000 + s.t, s => 1000 + s.t, 0, 1, 24,
     { xMin: 999, xMax: 1002, yMin: 999, yMax: 1002 });
  assert.equal(translated.length, 1);
});

const cartesianAnalysis = loadTsModule('src/components/visual-2d/cartesian-analysis.ts', {
  '@/lib/math-eval': compilerModule,
  './normalize-cartesian': normalizeCartesian,
});

test('analysis preserves exact symbolic bounds and substitutes only active parameters', () => {
  const a = cartesianAnalysis.parseAnalysisConstant('π/2');
  assert.equal(a.ok, true);
  assert.ok(Math.abs(a.value - Math.PI / 2) < 1e-12);
  assert.match(a.ascii, /pi/);
  assert.equal(cartesianAnalysis.parseAnalysisConstant('x').ok, false);
  assert.equal(cartesianAnalysis.parseAnalysisConstant('1/0').ok, false);
  const p = cartesianAnalysis.buildAnalysisPayload('integrate', 'y=a\\sin(x)', {a: -2.5}, {
    ...cartesianAnalysis.DEFAULT_ANALYSIS, lower: 'π', upper: '0',
  });
  assert.match(p.expression, /-2.5/);
  assert.match(p.expression, /sin/);
  assert.match(p.point_a, /pi/);
  assert.equal(p.point_b, '0');
  assert.throws(() => cartesianAnalysis.analysisExpression('a x', {}));
});

test('numerical derivative and tangent agree at regular points and reject cusps and poles', () => {
  const square = compilerModule.compileAsciiScalar('x**2');
  assert.ok(square.ok);
  const derivative = cartesianAnalysis.estimateDerivative(square.evaluate, {x: 2});
  assert.ok(Math.abs(derivative - 4) < 1e-6);
  const tangent = cartesianAnalysis.tangentAt(square.evaluate, {}, 2);
  assert.ok(tangent && Math.abs(tangent.slope - 4) < 1e-6 && tangent.y === 4);
  for (const expression of ['Abs(x)', '1/x', 'sqrt(x)', '(x**2-1)/(x-1)']) {
    const fn = compilerModule.compileAsciiScalar(expression);
    assert.ok(fn.ok);
    assert.equal(cartesianAnalysis.tangentAt(fn.evaluate, {}, expression.startsWith('(') ? 1 : 0), null);
  }
});

test('integral geometry splits positive and negative regions and preserves reversed bounds', () => {
  const fn = compilerModule.compileAsciiScalar('x');
  assert.ok(fn.ok);
  const result = cartesianAnalysis.sampleIntegralRegion(fn.evaluate, {}, -2, 3);
  assert.equal(result.incomplete, false);
  assert.equal(result.strips.length, 2);
  assert.equal(result.strips[0].positive, false);
  assert.equal(result.strips[1].positive, true);
  assert.equal(result.strips[0].points.at(-1).y, 0);
  assert.equal(result.strips[1].points[0].y, 0);
  const reverse = cartesianAnalysis.sampleIntegralRegion(fn.evaluate, {}, 3, -2);
  assert.equal(JSON.stringify(reverse), JSON.stringify(result));
  assert.equal(cartesianAnalysis.sampleIntegralRegion(fn.evaluate, {}, 1, 1).strips.length, 0);
});

test('integral region declines known singularities and supports smooth extrema', () => {
  const pole = compilerModule.compileAsciiScalar('1/x');
  const square = compilerModule.compileAsciiScalar('x**2');
  assert.ok(pole.ok && square.ok);
  assert.equal(cartesianAnalysis.sampleIntegralRegion(pole.evaluate, {}, -1, 1).incomplete, true);
  assert.equal(cartesianAnalysis.sampleIntegralRegion(pole.evaluate, {}, -1.123, 2.456).incomplete, true);
  assert.equal(cartesianAnalysis.sampleIntegralRegion(square.evaluate, {}, -1.123, 2.456).incomplete, false);
});

test('clips integral strips to the viewport with interpolated boundary values', () => {
  const points = [{x: -10, y: -10}, {x: 0, y: 0}, {x: 10, y: 10}];
  const visible = cartesianAnalysis.clipIntegralStrip(points, -2, 3);
  assert.equal(visible.length, 3);
  for (const [i, x] of [-2, 0, 3].entries()) {
    assert.equal(visible[i].x, x);
    assert.ok(Math.abs(visible[i].y - x) < 1e-12);
  }
  assert.equal(cartesianAnalysis.clipIntegralStrip(points, 11, 12).length, 0);
});

const mathPaste = loadTsModule('src/components/math/normalize-math-paste.ts');

test('normalizes copied Unicode and ASCII powers including multi-digit and negative exponents', () => {
  for (const [source, x, expected] of [
    ['x²', 3, 9], ['x^2', 3, 9], ['x**2', 3, 9],
    ['x¹²', 2, 4096], ['x^12', 2, 4096], ['x⁻²', 2, 0.25],
    ['x^-2', 2, 0.25], ['x^(2+1)', 2, 8], ['2^3^2', 0, 512],
    ['-x²', 3, -9], ['(-x)²', 3, 9], ['x^2/3', 3, 3],
    ['x^2x', 3, 27], ['x^(2^10)', 1, 1],
  ]) {
    const value = compilerModule.compileLatexScalar(mathPaste.normalizeMathPaste(source));
    assert.ok(value.ok, source);
    assert.ok(Math.abs(value.evaluate({x}) - expected) < 1e-10, source);
  }
});

test('recognizes pasted functions, dots, division, absolute value, radicals and constants', () => {
  for (const [source, scope, expected] of [
    ['a·sin(x)', {a: 2, x: Math.PI/2}, 2],
    ['a sin(x)', {a: 2, x: Math.PI/2}, 2],
    ['a*sin(x)', {a: 2, x: Math.PI/2}, 2],
    ['cos(π)', {}, -1], ['ln(e)', {}, 1],
    ['|x|', {x: -3}, 3], ['Abs(x)', {x: -3}, 3],
    ['1/x', {x: 2}, 0.5], ['1÷x', {x: 2}, 0.5],
    ['1⁄x', {x: 2}, 0.5], ['√25', {}, 5],
    ['sqrt(x+1)', {x: 3}, 2], ['√(x+1)', {x: 3}, 2],
    ['e^sin(x)', {x: Math.PI/2}, Math.E],
  ]) {
    const value = compilerModule.compileLatexScalar(mathPaste.normalizeMathPaste(source));
    assert.ok(value.ok, source);
    assert.ok(Math.abs(value.evaluate(scope) - expected) < 1e-10, source);
  }
});

test('preserves pasted LaTeX, explicit equations, and rejects unsupported commands', () => {
  const frac = '\\frac{x^{2}-1}{x-1}';
  assert.equal(mathPaste.normalizeMathPaste('$' + frac + '$'), frac);
  const normalized = normalizeCartesian.normalizeCartesianInput(mathPaste.normalizeMathPaste('y=x²'));
  assert.ok(normalized.ok);
  const compiled = compilerModule.compileLatexScalar(normalized.expressionLatex);
  assert.ok(compiled.ok);
  assert.equal(compiled.evaluate({x: 3}), 9);
  for (const source of ['\\text{abc}', '\\unknown{x}', 'x^', '1/0']) {
    assert.equal(compilerModule.compileLatexScalar(mathPaste.normalizeMathPaste(source)).ok, false, source);
  }
});

test('parser accepts equivalent MathLive delimiters and multiplication/division commands', () => {
  for (const [expression, expected] of [
    ['\\left\\vert x\\right\\vert', 2],
    ['\\lvert x\\rvert', 2],
    ['x\\div 2', -1], ['x\\slash 2', -1],
    ['x·2', -4], ['x×2', -4], ['x÷2', -1],
  ]) {
    const compiled = compilerModule.compileLatexScalar(expression);
    assert.ok(compiled.ok, expression);
    assert.equal(compiled.evaluate({x: -2}), expected);
  }
});

const mathPowerKey = loadTsModule('src/components/math/math-power-key.ts');

test('physical caret and Brazilian ABNT2 dead circumflex trigger the exponent editor', () => {
  const event = { key: '^', code: 'Digit6', shiftKey: true, ctrlKey: false,
    altKey: false, metaKey: false, isComposing: false };
  assert.equal(mathPowerKey.isPowerKey(event), true);
  assert.equal(mathPowerKey.isPowerKey({...event, key: 'Dead', code: 'Quote'}), true);
  assert.equal(mathPowerKey.isPowerInput('^'), true);
  assert.equal(mathPowerKey.isPowerInput('ˆ'), true);
  assert.equal(mathPowerKey.isPowerInput('\u0302'), true);
});

test('power shortcut does not consume tilde, unrelated dead keys, composition or system shortcuts', () => {
  const event = { key: '^', code: 'Digit6', shiftKey: true, ctrlKey: false,
    altKey: false, metaKey: false, isComposing: false };
  for (const patch of [
    {key:'Dead', code:'Quote', shiftKey:false},
    {key:'Dead', code:'BracketLeft'},
    {key:'Dead', code:'Digit6'},
    {key:'2', code:'Digit2', shiftKey:false},
    {ctrlKey:true}, {altKey:true}, {metaKey:true},
    {isComposing:true},
  ]) assert.equal(mathPowerKey.isPowerKey({...event, ...patch}), false, JSON.stringify(patch));
  assert.equal(mathPowerKey.isPowerInput('x^2'), false);
  assert.equal(mathPowerKey.isPowerInput('~'), false);
  assert.equal(mathPowerKey.isPowerInput(null), false);
});

test('physical circumflex opens one exponent and suppresses duplicate or synthetic input', () => {
  const event = {
    data: '^', inputType: 'insertText', isTrusted: true, cancelable: true, timeStamp: 110,
  };
  assert.equal(mathPowerKey.powerTextAction(event, null), 'move');
  assert.equal(mathPowerKey.powerTextAction(event, 100), 'suppress');
  assert.equal(mathPowerKey.powerTextAction({...event, cancelable:false}, 100), 'suppress');
  assert.equal(mathPowerKey.powerTextAction({...event, isTrusted:false}, null), 'ignore');
  assert.equal(mathPowerKey.powerTextAction({...event, data:'2'}, 100), 'ignore');
  assert.equal(mathPowerKey.powerTextAction({...event, inputType:'insertFromPaste'}, null), 'ignore');
  assert.equal(mathPowerKey.powerTextAction({...event, timeStamp:1200}, 100), 'move');
});

test('valid power parses, but an orphan nested exponent remains invalid', () => {
  const valid = compilerModule.compileLatexScalar('x^{2}');
  assert.ok(valid.ok);
  assert.equal(valid.evaluate({x:3}), 9);
  assert.equal(compilerModule.compileLatexScalar('x^{^2}').ok, false);
});
