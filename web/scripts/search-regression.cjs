/* eslint-disable @typescript-eslint/no-require-imports -- Node's CJS test harness loads transpiled output. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

process.env.NODE_PATH = path.resolve(__dirname, "../node_modules");
Module._initPaths();

const sourceRoot = path.resolve(__dirname, "../src/lib/search");
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "delhess-search-test-"));

function compileTree(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const item of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, item.name);
    const to = path.join(destination, item.name.replace(/\.ts$/, ".js"));
    if (item.isDirectory()) {
      compileTree(from, to);
    } else if (item.isFile() && item.name.endsWith(".ts")) {
      const result = ts.transpileModule(fs.readFileSync(from, "utf8"), {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      });
      fs.writeFileSync(to, result.outputText);
    }
  }
}

try {
  compileTree(sourceRoot, tempRoot);
  const { SEARCH_FEATURES, SEARCH_MODULES, searchCatalog } = require(path.join(tempRoot, "index.js"));

  const cases = [
    { query: "Derivada", include: ["calculator-derivative", "calculator-partial-derivative"], exclude: ["calculator-limit", "calculator-integral"] },
    { query: "Derivada parcial", include: ["calculator-partial-derivative", "calculator-partial-second", "grapher-partials", "lab-hessian", "formulas-partials", "lessons-partials"], exclude: ["calculator-derivative", "calculator-limit", "calculator-integral"] },
    { query: "Derivada parcial de segunda ordem", include: ["calculator-partial-second", "lab-hessian"], exclude: ["calculator-partial-derivative", "calculator-limit", "calculator-integral"] },
    { query: "Derivda parcial", include: ["calculator-partial-derivative", "grapher-partials"], exclude: ["calculator-limit", "calculator-integral"] },
    { query: "Limite", include: ["calculator-limit"], exclude: ["calculator-integral", "calculator-derivative", "calculator-partial-derivative"] },
    { query: "Limites", include: ["calculator-limit"], exclude: ["calculator-integral", "calculator-derivative"] },
    { query: "Limte", include: ["calculator-limit"], exclude: ["calculator-integral", "calculator-derivative"] },
    { query: "Integral", include: ["calculator-integral"], exclude: ["calculator-limit", "calculator-derivative", "calculator-partial-derivative"] },
    { query: "Hessia", include: ["calculator-partial-second", "lab-hessian", "formulas-hessian", "lessons-hessian"], exclude: ["calculator-limit", "calculator-integral"] },
    { query: "Hessiana", include: ["lab-hessian", "formulas-hessian"], exclude: ["calculator-limit", "calculator-integral"] },
    { query: "Matriz Hessiana", include: ["lab-hessian", "formulas-hessian"], exclude: ["calculator-limit", "calculator-integral"] },
    { query: "integracao", include: ["calculator-integral"], exclude: ["calculator-limit", "calculator-derivative"] },
    { query: "INTEGRAÇÃO", include: ["calculator-integral"], exclude: ["calculator-limit", "calculator-derivative"] },
    { query: "lImItE", include: ["calculator-limit"], exclude: ["calculator-integral", "calculator-derivative"] },
    { query: "zumborflax", include: [], exclude: ["calculator-limit", "calculator-integral", "calculator-derivative"] },
  ];

  for (const test of cases) {
    const ids = searchCatalog(test.query).map((feature) => feature.id);
    for (const id of test.include) assert.ok(ids.includes(id), `${test.query}: expected ${id}; got ${ids.join(", ")}`);
    for (const id of test.exclude) assert.ok(!ids.includes(id), `${test.query}: irrelevant result ${id}`);
  }

  for (const feature of SEARCH_FEATURES) {
    assert.ok(SEARCH_MODULES.some((module) => module.id === feature.moduleId), `${feature.id}: unknown module`);
    const page = path.join(__dirname, "../src/app/(app)", feature.destination.pathname.slice(1), "page.tsx");
    assert.ok(fs.existsSync(page), `${feature.id}: missing destination ${feature.destination.pathname}`);
    assert.ok(["available", "preview", "planned"].includes(feature.availability), `${feature.id}: invalid availability`);
  }

  console.log(`${cases.length} search regression cases passed; ${SEARCH_FEATURES.length} feature destinations and states validated.`);
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
