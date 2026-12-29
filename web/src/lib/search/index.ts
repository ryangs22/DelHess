import Fuse from "fuse.js";
import { MATH_CONCEPTS } from "./concepts";
import { calculatorFeatures } from "./modules/calculator";
import { moduleFeatures } from "./modules/modules";
import type { MathConcept, SearchFeature, SearchModule } from "./types";

export * from "./types";

export const SEARCH_MODULES: SearchModule[] = [
  { id: "calculator", label: "Calculadora simbólica", icon: calculatorFeatures[0].icon, order: 0 },
  { id: "grapher", label: "Estúdio de gráficos 2D/3D", icon: moduleFeatures[0].icon, order: 1 },
  { id: "lab", label: "Laboratório de intuição visual", icon: moduleFeatures[1].icon, order: 2 },
  { id: "tutor", label: "Tutor IA", icon: moduleFeatures[2].icon, order: 3 },
  { id: "checker", label: "Corretor de resoluções", icon: moduleFeatures[3].icon, order: 4 },
  { id: "formulas", label: "Formulário", icon: moduleFeatures[4].icon, order: 5 },
  { id: "lessons", label: "Aulas guiadas", icon: moduleFeatures[6].icon, order: 6 },
  { id: "counterexamples", label: "Pegadinhas e contraexemplos", icon: moduleFeatures[8].icon, order: 7 },
];

export const SEARCH_FEATURES: SearchFeature[] = [...calculatorFeatures, ...moduleFeatures];
export const SEARCH_SUGGESTIONS = ["Derivada parcial", "Limites", "Integral", "Matriz Hessiana"];

const STOP_WORDS = new Set(["a", "as", "o", "os", "de", "da", "das", "do", "dos", "e", "em", "para"]);
const normalize = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLocaleLowerCase("pt-BR")
  .replace(/\s+/g, " ")
  .trim();

function conceptTerms(concept: MathConcept) {
  return [...new Set([concept.name, ...concept.aliases, ...concept.abbreviations, ...concept.symbols].map(normalize))];
}

const fuzzyConcepts = new Fuse(MATH_CONCEPTS, {
  includeScore: true,
  ignoreLocation: true,
  ignoreDiacritics: true,
  threshold: 0.34,
  minMatchCharLength: 3,
  keys: [
    { name: "name", weight: 1.4 },
    { name: "aliases", weight: 1.2 },
    { name: "abbreviations", weight: 0.85 },
  ],
});

const fuzzyFeatures = new Fuse(SEARCH_FEATURES, {
  includeScore: true,
  ignoreLocation: true,
  ignoreDiacritics: true,
  threshold: 0.24,
  minMatchCharLength: 4,
  keys: [{ name: "title", weight: 1 }],
});

function queryWords(query: string) {
  return normalize(query).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function wordsMatch(query: string, term: string) {
  const words = queryWords(query);
  const termWords = term.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return words.length > 0 && words.every((word) => termWords.some((candidate) =>
    candidate === word || (Math.min(candidate.length, word.length) >= 4 && (candidate.startsWith(word) || word.startsWith(candidate))),
  ));
}

function exactTokenCoverage(query: string, concept: MathConcept) {
  const words = queryWords(query);
  const terms = conceptTerms(concept).map((term) => term.split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return Math.max(0, ...terms.map((termWords) => words.filter((word) => termWords.some((candidate) =>
    candidate === word || (Math.min(candidate.length, word.length) >= 4 && (candidate.startsWith(word) || word.startsWith(candidate))),
  )).length));
}

type ConceptMatch = { concept: MathConcept; phase: "exact" | "alias" | "prefix" | "words" | "fuzzy"; score: number };

function matchConcepts(rawQuery: string): ConceptMatch[] {
  const query = normalize(rawQuery);
  const exactCanonical = MATH_CONCEPTS.filter((concept) => normalize(concept.name) === query);
  if (exactCanonical.length) return exactCanonical.map((concept) => ({ concept, phase: "exact", score: 0 }));

  const exactAlias = MATH_CONCEPTS.filter((concept) =>
    [...concept.aliases, ...concept.abbreviations, ...concept.symbols].some((term) => normalize(term) === query),
  );
  if (exactAlias.length) return exactAlias.map((concept) => ({ concept, phase: "alias", score: 0 }));

  const prefix = MATH_CONCEPTS.filter((concept) => conceptTerms(concept).some((term) => term.startsWith(query)));
  if (prefix.length) return prefix.map((concept) => ({ concept, phase: "prefix", score: 0 }));

  const words = MATH_CONCEPTS.filter((concept) => conceptTerms(concept).some((term) => wordsMatch(query, term)));
  if (words.length) return words.map((concept) => ({ concept, phase: "words", score: 0 }));

  const fuzzy = fuzzyConcepts.search(rawQuery, { limit: 4 })
    .filter((result) => (result.score ?? 1) <= 0.33);
  if (!fuzzy.length) return [];
  const bestCoverage = Math.max(...fuzzy.map((result) => exactTokenCoverage(rawQuery, result.item)));
  const disambiguated = fuzzy.filter((result) => exactTokenCoverage(rawQuery, result.item) === bestCoverage);
  const best = disambiguated[0].score ?? 1;
  return disambiguated
    .filter((result) => (result.score ?? 1) <= best + 0.035)
    .map((result) => ({ concept: result.item, phase: "fuzzy", score: result.score ?? 1 }));
}

function descendantsOf(rootId: string) {
  const included = new Set([rootId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const concept of MATH_CONCEPTS) {
      if (concept.parentId && included.has(concept.parentId) && !included.has(concept.id)) {
        included.add(concept.id);
        expanded = true;
      }
    }
  }
  return included;
}

function distanceFrom(matchId: string, conceptId: string): number | undefined {
  let current = MATH_CONCEPTS.find((concept) => concept.id === conceptId);
  let distance = 0;
  while (current) {
    if (current.id === matchId) return distance;
    current = current.parentId ? MATH_CONCEPTS.find((concept) => concept.id === current?.parentId) : undefined;
    distance += 1;
  }
  return undefined;
}

function featurePath(feature: SearchFeature) {
  const params = new URLSearchParams(feature.destination.query);
  const suffix = params.size ? `?${params.toString()}` : "";
  return `${feature.destination.pathname}${suffix}`;
}

export interface SearchResult extends SearchFeature {
  href: string;
  module: SearchModule;
  relevance: number;
}

function orderedFeatures(features: SearchFeature[], priorities = new Map<string, number>()): SearchResult[] {
  return features
    .map((feature) => ({
      ...feature,
      href: featurePath(feature),
      module: SEARCH_MODULES.find((item) => item.id === feature.moduleId)!,
      relevance: priorities.get(feature.id) ?? 0,
    }))
    .sort((a, b) => a.module.order - b.module.order || a.relevance - b.relevance || a.title.localeCompare(b.title, "pt-BR"));
}

function searchFeatureNames(query: string): SearchFeature[] {
  const normalized = normalize(query);
  const exact = SEARCH_FEATURES.filter((feature) => normalize(feature.title) === normalized);
  if (exact.length) return exact;
  const prefix = SEARCH_FEATURES.filter((feature) => normalize(feature.title).startsWith(normalized));
  if (prefix.length) return prefix;
  const words = SEARCH_FEATURES.filter((feature) => wordsMatch(query, normalize(feature.title)));
  if (words.length) return words;
  return fuzzyFeatures.search(query, { limit: 4 })
    .filter((result) => (result.score ?? 1) <= 0.2)
    .map((result) => result.item);
}

/** Símbolos matemáticos cadastrados podem ter apenas um caractere. */
export function isSearchQuery(query: string): boolean {
  const normalized = normalize(query);
  return normalized.length >= 2 || (normalized.length > 0 &&
    MATH_CONCEPTS.some((concept) => concept.symbols.some((symbol) => normalize(symbol) === normalized)));
}

export function searchCatalog(query: string): SearchResult[] {
  const normalized = normalize(query);
  if (!isSearchQuery(query)) return [];

  const conceptMatches = matchConcepts(query);
  if (conceptMatches.length) {
    const related = new Set<string>();
    for (const match of conceptMatches) {
      for (const id of descendantsOf(match.concept.id)) related.add(id);
    }

    const ranked = SEARCH_FEATURES.map((feature) => {
      const distances = conceptMatches.flatMap((match) => feature.conceptIds
        .map((id) => distanceFrom(match.concept.id, id))
        .filter((distance): distance is number => distance !== undefined));
      return { feature, distance: distances.length ? Math.min(...distances) : Number.POSITIVE_INFINITY };
    }).filter(({ feature }) => feature.conceptIds.some((id) => related.has(id)))
      .sort((a, b) => a.distance - b.distance);

    return orderedFeatures(
      ranked.map(({ feature }) => feature),
      new Map(ranked.map(({ feature, distance }) => [feature.id, distance])),
    );
  }

  const featureMatches = searchFeatureNames(query);
  if (featureMatches.length) return orderedFeatures(featureMatches);

  const moduleMatches = SEARCH_MODULES.filter((module) =>
    normalize(module.label) === normalized || normalize(module.label).startsWith(normalized),
  );
  if (!moduleMatches.length) return [];
  const moduleIds = new Set(moduleMatches.map((module) => module.id));
  return orderedFeatures(SEARCH_FEATURES.filter((feature) => moduleIds.has(feature.moduleId)));
}
