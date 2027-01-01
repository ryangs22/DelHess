import { z } from "zod";

export const SCENE_SCHEMA_VERSION = 1 as const;
export const MAX_SCENE_LAYERS = 8;
export const MAX_SCENE_SLIDERS = 6;
export const MAX_SCENE_PARAM_LENGTH = 4096;
export const MAX_EXPRESSION_LENGTH = 500;

/** Alinhado ao enum GraphMode em web/prisma/schema.prisma */
export const graphModeSchema = z.enum(["G2D", "G3D", "VECTOR"]);
export type GraphMode = z.infer<typeof graphModeSchema>;

const finiteNumber = z.number().finite();
const exprString = z.string().trim().min(1).max(MAX_EXPRESSION_LENGTH);
const colorString = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Cor deve estar no formato hexadecimal #RRGGBB.")
  .optional();
const layerIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[a-zA-Z0-9_-]+$/);

export const sliderSchema = z
  .object({
    name: z.string().regex(/^(?:[a-z]|theta|phi)$/),
    value: finiteNumber,
    min: finiteNumber,
    max: finiteNumber,
    step: finiteNumber.positive(),
  })
  .strict()
  .superRefine((s, ctx) => {
    if (s.min >= s.max) {
      ctx.addIssue({ code: "custom", message: "min deve ser menor que max." });
    }
    if (s.value < s.min || s.value > s.max) {
      ctx.addIssue({ code: "custom", message: "value deve estar dentro de [min, max]." });
    }
  });

export const viewport2DSchema = z
  .object({
    xMin: finiteNumber,
    xMax: finiteNumber,
    yMin: finiteNumber,
    yMax: finiteNumber,
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.xMin >= v.xMax) {
      ctx.addIssue({ code: "custom", message: "xMin deve ser menor que xMax." });
    }
    if (v.yMin >= v.yMax) {
      ctx.addIssue({ code: "custom", message: "yMin deve ser menor que yMax." });
    }
  });

export const viewport3DSchema = z
  .object({
    xMin: finiteNumber,
    xMax: finiteNumber,
    yMin: finiteNumber,
    yMax: finiteNumber,
    zMin: finiteNumber.optional(),
    zMax: finiteNumber.optional(),
    cameraPosition: z.tuple([finiteNumber, finiteNumber, finiteNumber]).optional(),
    cameraTarget: z.tuple([finiteNumber, finiteNumber, finiteNumber]).optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.xMin >= v.xMax || v.yMin >= v.yMax) {
      ctx.addIssue({ code: "custom", message: "Limites 3D devem ter min < max." });
    }
    if (v.zMin !== undefined && v.zMax !== undefined && v.zMin >= v.zMax) {
      ctx.addIssue({ code: "custom", message: "zMin deve ser menor que zMax." });
    }
  });

export const lineStyleSchema = z.enum(["solid", "dashed", "dotted"]);
export type LineStyle = z.infer<typeof lineStyleSchema>;

const cartesian2DLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.literal("cartesian2d"),
    label: z.string().trim().min(1).max(16).optional(),
    latex: exprString,
    color: colorString,
    lineWidth: z.number().min(1).max(6).optional(),
    lineStyle: lineStyleSchema.optional(),
    visible: z.boolean().default(true),
  })
  .strict();

const parametric2DLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.literal("parametric2d"),
    label: z.string().trim().min(1).max(16).optional(),
    xLatex: exprString,
    yLatex: exprString,
    tMin: finiteNumber,
    tMax: finiteNumber,
    color: colorString,
    lineWidth: z.number().min(1).max(6).optional(),
    lineStyle: lineStyleSchema.optional(),
    visible: z.boolean().default(true),
  })
  .strict()
  .superRefine((l, ctx) => {
    if (l.tMin >= l.tMax || !Number.isFinite(l.tMax - l.tMin)) {
      ctx.addIssue({ code: "custom", message: "tMin deve ser menor que tMax." });
    }
  });

const polar2DLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.literal("polar2d"),
    label: z.string().trim().min(1).max(16).optional(),
    rLatex: exprString,
    thetaMin: finiteNumber,
    thetaMax: finiteNumber,
    color: colorString,
    lineWidth: z.number().min(1).max(6).optional(),
    lineStyle: lineStyleSchema.optional(),
    visible: z.boolean().default(true),
  })
  .strict()
  .superRefine((l, ctx) => {
    if (l.thetaMin >= l.thetaMax || !Number.isFinite(l.thetaMax - l.thetaMin)) {
      ctx.addIssue({ code: "custom", message: "thetaMin deve ser menor que thetaMax." });
    }
  });

const contour2DLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.literal("contour2d"),
    label: z.string().trim().min(1).max(16).optional(),
    latex: exprString,
    levels: z.array(finiteNumber).min(1).max(16).optional(),
    color: colorString,
    lineWidth: z.number().min(1).max(6).optional(),
    lineStyle: lineStyleSchema.optional(),
    visible: z.boolean().default(true),
  })
  .strict();

const implicit2DLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.literal("implicit2d"),
    label: z.string().trim().min(1).max(16).optional(),
    latex: exprString,
    color: colorString,
    lineWidth: z.number().min(1).max(6).optional(),
    lineStyle: lineStyleSchema.optional(),
    visible: z.boolean().default(true),
  })
  .strict();

const surface3DLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.literal("surface3d"),
    latex: exprString,
    wireframe: z.boolean().default(false),
    showTangentPlane: z.boolean().default(false),
    pointX: finiteNumber.default(0),
    pointY: finiteNumber.default(0),
    visible: z.boolean().default(true),
  })
  .strict();

const vectorFieldLayerSchema = z
  .object({
    id: layerIdSchema,
    kind: z.enum(["vector2d", "vector3d"]),
    latex: exprString,
    color: colorString,
    visible: z.boolean().default(true),
  })
  .strict();

export const sceneLayerSchema = z.discriminatedUnion("kind", [
  cartesian2DLayerSchema,
  parametric2DLayerSchema,
  polar2DLayerSchema,
  contour2DLayerSchema,
  implicit2DLayerSchema,
  surface3DLayerSchema,
  vectorFieldLayerSchema,
]);

export type SceneLayer = z.infer<typeof sceneLayerSchema>;

export const graphSceneSchema = z
  .object({
    version: z.literal(SCENE_SCHEMA_VERSION),
    mode: graphModeSchema,
    title: z.string().trim().min(1).max(120).default("Cena DelHess"),
    viewport2d: viewport2DSchema.optional(),
    viewport3d: viewport3DSchema.optional(),
    layers: z.array(sceneLayerSchema).min(1).max(MAX_SCENE_LAYERS),
    sliders: z.array(sliderSchema).max(MAX_SCENE_SLIDERS).default([]),
  })
  .strict()
  .superRefine((scene, ctx) => {
    const sliderNames = new Set(scene.sliders.map((s) => s.name));
    if (sliderNames.size !== scene.sliders.length) {
      ctx.addIssue({ code: "custom", message: "Nomes de sliders devem ser únicos." });
    }
    const layerIds = new Set(scene.layers.map((l) => l.id));
    if (layerIds.size !== scene.layers.length) {
      ctx.addIssue({ code: "custom", message: "IDs de camadas devem ser únicos." });
    }
  });

export type GraphScene = z.infer<typeof graphSceneSchema>;

export function encodeSceneToParam(scene: GraphScene): string {
  const validated = graphSceneSchema.parse(scene);
  const json = JSON.stringify(validated);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  const base64Url = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  if (base64Url.length > MAX_SCENE_PARAM_LENGTH) {
    throw new Error(`Cena serializada excede o limite de ${MAX_SCENE_PARAM_LENGTH} caracteres.`);
  }
  return base64Url;
}

export type DecodeSceneResult =
  | { ok: true; scene: GraphScene }
  | { ok: false; error: string };

export function decodeSceneFromParam(raw: string): DecodeSceneResult {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_SCENE_PARAM_LENGTH) {
    return { ok: false, error: "Parâmetro de cena ausente ou excede o limite permitido." };
  }
  if (!/^[A-Za-z0-9_-]+$/.test(raw)) {
    return { ok: false, error: "Parâmetro de cena possui caracteres inválidos." };
  }
  try {
    const padded = raw.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (raw.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    const checked = graphSceneSchema.safeParse(parsed);
    if (!checked.success) {
      return { ok: false, error: "Estrutura de cena inválida ou incompatível." };
    }
    return { ok: true, scene: checked.data };
  } catch {
    return { ok: false, error: "Não foi possível decodificar a cena compartilhada." };
  }
}
