import type { MathConcept } from "../types";

export const calculusConcepts: MathConcept[] = [
  {
    id: "calculus.derivative",
    name: "Derivada",
    aliases: ["Derivadas", "Derivar", "Diferenciação", "Taxa de variação"],
    abbreviations: ["diff", "d/dx", "dy/dx"],
    symbols: ["f'(x)", "dy/dx"],
  },
  {
    id: "calculus.derivative.partial",
    name: "Derivada parcial",
    aliases: ["Derivadas parciais", "Derivada em x", "Derivada em y"],
    abbreviations: ["partial derivative"],
    symbols: ["∂f/∂x", "∂f/∂y"],
    parentId: "calculus.derivative",
  },
  {
    id: "calculus.derivative.partial.second-order",
    name: "Derivada parcial de segunda ordem",
    aliases: ["Derivadas parciais de segunda ordem", "Segunda ordem parcial", "Derivadas mistas"],
    abbreviations: ["fxx", "fxy", "∂²"],
    symbols: ["∂²f/∂x²", "∂²f/∂x∂y"],
    parentId: "calculus.derivative.partial",
  },
  {
    id: "calculus.derivative.partial.second-order.hessian",
    name: "Matriz Hessiana",
    aliases: ["Hessiana", "Hessian", "Matriz de Hessiana"],
    abbreviations: ["Hf", "Hess"],
    symbols: ["H_f", "∂²f"],
    parentId: "calculus.derivative.partial.second-order",
  },
  {
    id: "calculus.limit",
    name: "Limite",
    aliases: ["Limites", "Limite de função", "Limites de funções", "Tende a"],
    abbreviations: ["lim"],
    symbols: ["lim", "∞"],
  },
  {
    id: "calculus.integral",
    name: "Integral",
    aliases: ["Integrais", "Integração", "Integral definida", "Integral indefinida", "Antiderivada", "Primitiva"],
    abbreviations: ["int"],
    symbols: ["∫", "∬", "∭"],
  },
];
