/* eslint-disable @typescript-eslint/no-require-imports */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

const parserSource = fs.readFileSync('src/lib/calculator/latex-parser.ts', 'utf8');
const compiled = ts.transpileModule(parserSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const parserModule = { exports: {} };
vm.runInNewContext(`(function(exports,require,module){${compiled}\n})(parserModule.exports,require,parserModule)`, { parserModule, require });
const convert = parserModule.exports.latexToExpression;
const explicitSource = fs.readFileSync('src/lib/calculator/explicit-operator.ts', 'utf8');
const explicitJs = ts.transpileModule(explicitSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
const explicitModule = { exports: {} };
vm.runInNewContext(`(function(exports,require,module){${explicitJs}\n})(explicitModule.exports,explicitRequire,explicitModule)`, { explicitModule, explicitRequire: (name) => name === '@/lib/calculator/latex-parser' ? parserModule.exports : require(name) });
const payloadSource = fs.readFileSync('src/lib/calculator/build-payload.ts', 'utf8');
const payloadJs = ts.transpileModule(payloadSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
const payloadModule = { exports: {} };
vm.runInNewContext(`(function(exports,require,module){${payloadJs}\n})(payloadModule.exports,payloadRequire,payloadModule)`, { payloadModule, payloadRequire: (name) => name === '@/lib/calculator/latex-parser' ? parserModule.exports : name === '@/lib/calculator/explicit-operator' ? explicitModule.exports : require(name) });
const buildPayload = payloadModule.exports.buildPayload;
const contractsSource = fs.readFileSync('src/lib/calculator/contracts.ts', 'utf8');
const contractsJs = ts.transpileModule(contractsSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
const contractsModule = { exports: {} };
vm.runInNewContext(`(function(exports,require,module){${contractsJs}\n})(contractsModule.exports,require,contractsModule)`, { contractsModule, require });
const contracts = contractsModule.exports;

const cases = [
  ['x cubed', 'x^3', '(x)**3'], ['polynomial', 'x^2+2x+1', '(((x)**2+2*x)+1)'],
  ['implicit product', '2x(x+1)', '2*x*((x+1))'], ['product of groups', '(x+1)(x-1)', '((x+1))*((x-1))'],
  ['negative square', '-x^2', '-(x)**2'], ['square of negative', '(-x)^2', '((-x))**2'],
  ['negative exponent', 'x^{-2}', '(x)**(-2)'], ['fraction exponent', 'x^{1/2}', '(x)**((1/2))'],
  ['fraction denominator', '\\frac{1}{x+1}', '(1)/((x+1))'],
  ['nested fractions', '\\frac{1}{1+\\frac{1}{x}}', '(1)/((1+(1)/(x)))'],
  ['domain preserving quotient', '\\frac{x^2-1}{x-1}', '(((x)**2-1))/((x-1))'],
  ['square root', '\\sqrt{x+1}', 'sqrt(((x+1)))'],
  ['sine', '\\sin(x)', 'sin((x))'], ['cosine', '\\cos(x)', 'cos((x))'], ['tangent', '\\tan(x)', 'tan((x))'],
  ['arcsine', '\\arcsin(x)', 'asin((x))'], ['arccosine', '\\arccos(x)', 'acos((x))'], ['arctangent', '\\arctan(x)', 'atan((x))'],
  ['hyperbolic sine', '\\sinh(x)', 'sinh((x))'], ['hyperbolic cosine', '\\cosh(x)', 'cosh((x))'], ['hyperbolic tangent', '\\tanh(x)', 'tanh((x))'],
  ['natural log', '\\ln(x)', 'log((x))'], ['base two log', '\\log_{2}(x)', 'log((x),(2))'],
  ['absolute value', '|x-1|', 'Abs((x-1))'], ['pi', '\\pi', 'pi'], ['Euler constant', 'e', 'E'],
  ['positive infinity', '\\infty', 'oo'], ['negative infinity', '-\\infty', '-oo'],
  ['decimal remains text', '0.1+0.2', '(0.1+0.2)'], ['decimal comma top-level', '0,1+0,2', '(0.1+0.2)'],
  ['2d vector', '(x,y)', '(x,y)'], ['3d vector', '(x,y,z)', '(x,y,z)'],
  ['vector with compound components', '(x+1, y^2, \\sin(z))', '((x+1),(y)**2,sin((z)))'],
];
for (const [label, input, expected] of cases) test(`converts ${label}`, () => assert.equal(convert(input), expected));

const rejected = [
  ['empty expression', ''], ['incomplete fraction', '\\frac{1}'], ['incomplete exponent', 'x^'],
  ['unbalanced parenthesis', '(x+1'], ['unknown latex command', '\\evil{x}'],
  ['unsupported indexed root', '\\sqrt[3]{-8}'], ['unsupported syntax', 'x;alert'],
  ['malformed vector separator', '(x,,y)'], ['four component vector', '(x,y,z,t)'],
  ['unsupported imaginary constant', '\\imaginary'], ['unmatched absolute value', '|x+1'],
  ['unknown function', '\\foo(x)'], ['empty fraction numerator', '\\frac{}{x}'],
  ['unclosed group', '{x+1'], ['unexpected closing group', 'x+1}'], ['unsupported environment', '\\begin{matrix}x\\end{matrix}'],
];
for (const [label, input] of rejected) test(`rejects ${label}`, () => assert.throws(() => convert(input)));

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
  assert.equal(contracts.calcRequestSchemas.integrate.safeParse({ expression: 'x', bounds: [['x','0','1'],['x','0','2']] }).success, false);
});
test('vector schema enforces unique dimensions and 3d curl', () => {
  assert.equal(contracts.calcRequestSchemas.vector.safeParse({ expression: '(x,y)', operation: 'curl', variables: ['x','y'] }).success, false);
  assert.equal(contracts.calcRequestSchemas.vector.safeParse({ expression: 'x', operation: 'gradient', variables: ['x','x'] }).success, false);
});
test('response schema accepts valid inconclusive and special states', () => {
  for (const status of ['exact','numeric','unknown','does_not_exist','divergent','error']) {
    assert.equal(contracts.responseSchema.safeParse({ status, operation: 'limit', result_latex: null, approx_value: null, steps: [], warnings: [], meta: {} }).success, true);
  }
});
const params = { expression:'x^3', variable:'x', order:'2', point:'0', direction:'+-', mode:'indefinite', dimension:2, vectorOperation:'gradient', components:['x','y'], lower:['0','0','0'], upper:['1','2','3'], variables:['x','y','z'], degree:'5' };
test('builds derivative, limit, and series payloads with converted parameters', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('diff', params))), { expression:'(x)**3',variable:'x',order:2 });
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('limit', {...params,point:'-\\infty'}))), { expression:'(x)**3',variable:'x',point:'-oo' });
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('series', {...params,point:'2',degree:'4'}))), { expression:'(x)**3',variable:'x',point:'2',n:4 });
});
test('builds indefinite, definite and multiple integration payloads in backend order', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('integrate', params))), { expression:'(x)**3',variable:'x' });
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('integrate', {...params,mode:'definite'}))), { expression:'(x)**3',variable:'x',point_a:'0',point_b:'1' });
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('integrate', {...params,mode:'multiple'}))), { expression:'(x)**3',bounds:[['x','0','1'],['y','0','2']] });
});
test('builds vector and component payloads and rejects dimension mismatch', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('vector', params))), { expression:'(x)**3',operation:'gradient',variables:['x','y'] });
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('vector', {...params,vectorOperation:'curl',dimension:3,components:['-y','x','0']}))), { expression:'(-y,x,0)',operation:'curl',variables:['x','y','z'] });
  assert.throws(() => buildPayload('vector', {...params,vectorOperation:'curl',dimension:2}), /três dimensões/);
});
test('recognizes explicit second and partial derivatives without parsing operator notation algebraically', () => {
  const second = explicitModule.exports.extractExplicitOperator('\\frac{d^2}{dx^2}\\left(x^4\\right)');
  assert.equal(second.operation, 'diff'); assert.equal(second.expression, 'x^4'); assert.equal(second.order, 2);
  const partial = explicitModule.exports.extractExplicitOperator('\\frac{\\partial}{\\partial x}\\left(x^2y^3\\right)');
  assert.equal(partial.variable, 'x'); assert.equal(partial.expression, 'x^2y^3');
  assert.equal(buildPayload('diff', { ...params, order:'2', expression: '\\frac{d^2}{dx^2}\\left(x^4\\right)' }).order, 2);
});
test('recognizes explicit bilateral and one-sided limit notation', () => {
  const bilateral = explicitModule.exports.extractExplicitOperator('\\lim_{x\\to0}\\frac{1}{x}');
  assert.deepEqual(JSON.parse(JSON.stringify(bilateral)), { operation:'limit',expression:'\\frac{1}{x}',variable:'x',point:'0',direction:'+-' });
});
test('recognizes explicit supported integrals without treating the integral sign as algebra', () => {
  const indefinite = explicitModule.exports.extractExplicitOperator('\\int x^2 \\, dx');
  assert.equal(indefinite.variable, 'x'); assert.equal(indefinite.expression, 'x^2');
  const defined = explicitModule.exports.extractExplicitOperator('\\int_{0}^{2} x^2 \\, dx');
  assert.equal(defined.lower, '0'); assert.equal(defined.upper, '2');
  assert.deepEqual(JSON.parse(JSON.stringify(buildPayload('integrate', { ...params, mode:'definite', expression:'\\int_{0}^{2} x^2 \\, dx' }))), { expression:'(x)**2', point_a:'0', point_b:'2', variable:'x' });
});
