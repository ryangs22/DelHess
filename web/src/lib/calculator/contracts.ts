import { z } from "zod";

export const variableSchema = z.string().regex(/^(?:[a-z]|theta|phi)$/);
const expr = z.string().min(1).max(500);
const shortText = z.string().min(1).max(100);
const common = { expression: expr };

export const calcRequestSchemas = {
  diff: z
    .object({
      ...common,
      variable: variableSchema.optional(),
      order: z.number().int().min(1).max(8).optional(),
    })
    .strict(),
  limit: z
    .object({
      ...common,
      variable: variableSchema.optional(),
      point: shortText.optional(),
      direction: z.enum(["+", "-", "+-"]).optional(),
    })
    .strict(),
  integrate: z
    .object({
      ...common,
      variable: variableSchema.optional(),
      point_a: shortText.optional(),
      point_b: shortText.optional(),
      bounds: z.array(z.tuple([variableSchema, shortText, shortText])).min(2).max(3).optional(),
    })
    .strict()
    .superRefine((v, ctx) => {
      if ((v.point_a === undefined) !== (v.point_b === undefined)) {
        ctx.addIssue({ code: "custom", message: "point_a e point_b devem ser enviados juntos." });
      }
      if (v.bounds && (v.point_a !== undefined || v.point_b !== undefined)) {
        ctx.addIssue({
          code: "custom",
          message: "bounds não pode ser combinado com point_a/point_b.",
        });
      }
      if (v.bounds && new Set(v.bounds.map(([name]) => name)).size !== v.bounds.length) {
        ctx.addIssue({
          code: "custom",
          message: "Variáveis de integração devem ser distintas.",
        });
      }
    }),
  series: z
    .object({
      ...common,
      variable: variableSchema.optional(),
      point: shortText.optional(),
      n: z.number().int().min(0).max(12).optional(),
    })
    .strict(),
  vector: z
    .object({
      ...common,
      variables: z.array(variableSchema).min(2).max(3).optional(),
      operation: z.enum(["gradient", "hessian", "divergence", "curl"]),
    })
    .strict()
    .superRefine((v, ctx) => {
      if (v.variables && new Set(v.variables).size !== v.variables.length) {
        ctx.addIssue({ code: "custom", message: "variables não pode repetir nomes." });
      }
      if (v.operation === "curl" && v.variables?.length === 2) {
        ctx.addIssue({ code: "custom", message: "curl exige três variáveis." });
      }
    }),
} as const;

export const operations = ["diff", "limit", "integrate", "series", "vector"] as const;
export type CalcOperation = (typeof operations)[number];

export const responseSchema = z
  .object({
    status: z.enum(["exact", "numeric", "unknown", "does_not_exist", "divergent", "error"]),
    operation: z.string(),
    result_latex: z.string().nullable().optional(),
    sympy_expr: z.string().nullable().optional(),
    approx_value: z.number().finite().nullable().optional(),
    result_type: z.enum(["scalar", "vector", "matrix"]).nullable().optional(),
    shape: z.array(z.number().int().nonnegative()).nullable().optional(),
    steps: z.array(z.record(z.string(), z.unknown())).optional(),
    warnings: z.array(z.string()).optional(),
    error: z.record(z.string(), z.unknown()).nullable().optional(),
    meta: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export type CalcResponse = z.infer<typeof responseSchema>;