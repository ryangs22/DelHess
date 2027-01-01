/* eslint-disable @typescript-eslint/no-require-imports -- Node's CJS test harness loads transpiled output. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

process.env.NODE_PATH = path.resolve(__dirname, "../node_modules");
Module._initPaths();

const sourceRoot = path.resolve(__dirname, "../src/lib");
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
  compileTree(path.join(sourceRoot, "search"), path.join(tempRoot, "search"));
  compileTree(path.join(sourceRoot, "calculator"), path.join(tempRoot, "calculator"));
  const { SEARCH_FEATURES, SEARCH_MODULES, searchCatalog, isSearchQuery } = require(
    path.join(tempRoot, "search/index.js")
  );
  const { getCalculatorPreset } = require(path.join(tempRoot, "calculator/navigation.js"));

  const cases = [
    {
      query: "Derivada",
      include: ["calculator-derivative", "calculator-partial-derivative"],
      exclude: ["calculator-limit", "calculator-integral"],
    },
    {
      query: "Derivada parcial",
      include: [
        "calculator-partial-derivative",
        "calculator-partial-second",
        "grapher-partials",
        "lab-hessian",
        "formulas-partials",
        "lessons-partials",
      ],
      exclude: ["calculator-derivative", "calculator-limit", "calculator-integral"],
    },
    {
      query: "Derivada parcial de segunda ordem",
      include: ["calculator-partial-second", "lab-hessian"],
      exclude: ["calculator-partial-derivative", "calculator-limit", "calculator-integral"],
    },
    {
      query: "Derivda parcial",
      include: ["calculator-partial-derivative", "grapher-partials"],
      exclude: ["calculator-limit", "calculator-integral"],
    },
    {
      query: "Limite",
      include: ["calculator-limit"],
      exclude: ["calculator-integral", "calculator-derivative", "calculator-partial-derivative"],
    },
    {
      query: "Limites",
      include: ["calculator-limit"],
      exclude: ["calculator-integral", "calculator-derivative"],
    },
    {
      query: "Limte",
      include: ["calculator-limit"],
      exclude: ["calculator-integral", "calculator-derivative"],
    },
    {
      query: "Integral",
      include: ["calculator-integral"],
      exclude: ["calculator-limit", "calculator-derivative", "calculator-partial-derivative"],
    },
    {
      query: "Hessia",
      include: ["calculator-hessian", "lab-hessian", "formulas-hessian", "lessons-hessian"],
      exclude: ["calculator-limit", "calculator-integral"],
    },
    {
      query: "Hessiana",
      include: ["calculator-hessian", "lab-hessian", "formulas-hessian"],
      exclude: ["calculator-partial-second", "calculator-limit", "calculator-integral"],
    },
    {
      query: "Matriz Hessiana",
      include: ["calculator-hessian", "lab-hessian", "formulas-hessian"],
      exclude: ["calculator-partial-second", "calculator-limit", "calculator-integral"],
    },
    {
      query: "integracao",
      include: ["calculator-integral"],
      exclude: ["calculator-limit", "calculator-derivative"],
    },
    {
      query: "INTEGRAÇÃO",
      include: ["calculator-integral"],
      exclude: ["calculator-limit", "calculator-derivative"],
    },
    {
      query: "lImItE",
      include: ["calculator-limit"],
      exclude: ["calculator-integral", "calculator-derivative"],
    },
    {
      query: "Integral dupla",
      include: ["calculator-double-integral"],
      exclude: ["calculator-triple-integral", "calculator-limit"],
    },
    {
      query: "Integral tripla",
      include: ["calculator-triple-integral"],
      exclude: ["calculator-double-integral", "calculator-limit"],
    },
    {
      query: "∬",
      include: ["calculator-double-integral"],
      exclude: ["calculator-triple-integral"],
    },
    {
      query: "Séries",
      include: ["calculator-series", "calculator-taylor", "calculator-maclaurin"],
      exclude: ["calculator-integral", "calculator-limit"],
    },
    {
      query: "Taylor",
      include: ["calculator-taylor"],
      exclude: ["calculator-maclaurin", "calculator-integral"],
    },
    {
      query: "Maclaurin",
      include: ["calculator-maclaurin"],
      exclude: ["calculator-taylor"],
    },
    {
      query: "Gradiente",
      include: ["calculator-gradient"],
      exclude: ["calculator-hessian", "calculator-curl"],
    },
    {
      query: "Divergente",
      include: ["calculator-divergence"],
      exclude: ["calculator-curl", "calculator-integral"],
    },
    {
      query: "Rotacional",
      include: ["calculator-curl"],
      exclude: ["calculator-divergence", "calculator-limit"],
    },
    {
      query: "Cálculo vetorial",
      include: [
        "calculator-gradient",
        "calculator-hessian",
        "calculator-divergence",
        "calculator-curl",
      ],
      exclude: ["calculator-limit"],
    },
    {
      query: "zumborflax",
      include: [],
      exclude: ["calculator-limit", "calculator-integral", "calculator-derivative"],
    },
  ];

  for (const test of cases) {
    const results = searchCatalog(test.query);
    const ids = results.map((feature) => feature.id);
    for (const result of results) {
      if (result.moduleId === "calculator") {
        assert.equal(result.href, `/calculator?tool=${result.destination.query.tool}`);
      }
    }
    for (const id of test.include) {
      assert.ok(ids.includes(id), `${test.query}: expected ${id}; got ${ids.join(", ")}`);
    }
    for (const id of test.exclude) {
      assert.ok(!ids.includes(id), `${test.query}: irrelevant result ${id}`);
    }
    if (test.include.length === 0) {
      assert.equal(ids.length, 0, `${test.query}: expected empty results`);
    }
  }

  const expectedTools = {
    "calculator-derivative": ["derivative", "diff"],
    "calculator-partial-derivative": ["partial", "diff"],
    "calculator-partial-second": ["partial-second", "diff"],
    "calculator-limit": ["limit", "limit"],
    "calculator-integral": ["integral", "integrate"],
    "calculator-double-integral": ["double-integral", "integrate"],
    "calculator-triple-integral": ["triple-integral", "integrate"],
    "calculator-series": ["series", "series"],
    "calculator-taylor": ["taylor", "series"],
    "calculator-maclaurin": ["maclaurin", "series"],
    "calculator-gradient": ["gradient", "vector"],
    "calculator-hessian": ["hessian", "vector"],
    "calculator-divergence": ["divergence", "vector"],
    "calculator-curl": ["curl", "vector"],
  };

  assert.equal(
    SEARCH_FEATURES.filter((f) => f.moduleId === "calculator").length,
    Object.keys(expectedTools).length
  );

  for (const [id, [tool, operation]] of Object.entries(expectedTools)) {
    const feature = SEARCH_FEATURES.find((f) => f.id === id);
    assert.ok(feature, `${id}: missing feature`);
    assert.equal(feature.availability, "available", `${id}: incorrect state`);
    assert.equal(feature.destination.pathname, "/calculator");
    assert.equal(feature.destination.query?.tool, tool);
    assert.equal(getCalculatorPreset(tool)?.operation, operation);
  }

  assert.equal(getCalculatorPreset("partial-second")?.params?.order, "2");
  assert.equal(getCalculatorPreset("double-integral")?.params?.mode, "multiple");
  assert.equal(getCalculatorPreset("double-integral")?.params?.dimension, 2);
  assert.equal(getCalculatorPreset("triple-integral")?.params?.dimension, 3);
  assert.equal(getCalculatorPreset("triple-integral")?.params?.mode, "multiple");
  assert.equal(getCalculatorPreset("taylor")?.seriesKind, "taylor");
  assert.equal(getCalculatorPreset("maclaurin")?.seriesKind, "maclaurin");
  assert.equal(getCalculatorPreset("hessian")?.params?.vectorOperation, "hessian");
  assert.equal(getCalculatorPreset("gradient")?.params?.vectorOperation, "gradient");
  assert.equal(getCalculatorPreset("divergence")?.params?.vectorOperation, "divergence");
  assert.equal(getCalculatorPreset("curl")?.params?.vectorOperation, "curl");
  assert.equal(getCalculatorPreset("curl")?.params?.dimension, 3);

  for (const invalid of [null, "", "unknown", "__proto__", "constructor"]) {
    assert.equal(getCalculatorPreset(invalid), undefined);
  }

  assert.equal(isSearchQuery("∫"), true);
  assert.equal(isSearchQuery("x"), false);
  assert.equal(isSearchQuery(""), false);

  for (const feature of SEARCH_FEATURES) {
    assert.ok(
      SEARCH_MODULES.some((module) => module.id === feature.moduleId),
      `${feature.id}: unknown module`
    );
    const page = path.join(
      __dirname,
      "../src/app/(app)",
      feature.destination.pathname.slice(1),
      "page.tsx"
    );
    assert.ok(fs.existsSync(page), `${feature.id}: missing destination ${feature.destination.pathname}`);
    assert.ok(
      ["available", "preview", "planned"].includes(feature.availability),
      `${feature.id}: invalid availability`
    );
    if (feature.moduleId !== "calculator") {
      assert.notEqual(
        feature.availability,
        "available",
        `${feature.id}: future module prematurely marked available`
      );
    }
  }

  console.log(
    `${cases.length} search regression cases passed; ${SEARCH_FEATURES.length} feature destinations and states validated; ${Object.keys(expectedTools).length} calculator presets validated.`
  );
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}