import { z } from "zod";

export const LIMITS = {
  maxPayloadBytes: 512 * 1024,
  maxSurfaces: 50,
  maxLayersPerSurface: 10,
  maxOpeningsPerSurface: 30,
  maxPaintTypes: 50,
  maxCanSizes: 20,
  maxNameLength: 120,
  maxNotesLength: 1000,
  maxShortLength: 160,
} as const;

const nonNegative = z.coerce.number().finite().min(0);
const positive = z.coerce.number().finite().gt(0);

export const openingSchema = z.object({
  id: z.string().max(64),
  kind: z.enum(["door", "window"]),
  width: nonNegative,
  height: nonNegative,
  quantity: z.coerce.number().finite().int().min(0).max(999),
});

export const layerSchema = z.object({
  id: z.string().max(64),
  paintTypeId: z.string().min(1).max(64),
  coats: z.coerce.number().finite().int().min(1).max(10),
});

export const surfaceSchema = z.object({
  id: z.string().max(64),
  name: z.string().trim().max(LIMITS.maxNameLength),
  areaMode: z.enum(["direct", "dimensions"]),
  area: nonNegative,
  length: nonNegative,
  width: nonNegative,
  dimensionLabel: z.enum(["height", "width"]),
  openings: z.array(openingSchema).max(LIMITS.maxOpeningsPerSurface),
  layers: z.array(layerSchema).min(1).max(LIMITS.maxLayersPerSurface),
});

export const estimateInputSchema = z.object({
  surfaces: z.array(surfaceSchema).min(1).max(LIMITS.maxSurfaces),
});

export const estimateMetaSchema = z.object({
  name: z.string().trim().min(1, "Estimate name is required").max(LIMITS.maxNameLength),
  client: z.string().trim().max(LIMITS.maxShortLength),
  address: z.string().trim().max(LIMITS.maxShortLength),
  preparedBy: z.string().trim().max(LIMITS.maxShortLength),
  contact: z.string().trim().max(LIMITS.maxShortLength),
  notes: z.string().trim().max(LIMITS.maxNotesLength),
});

export const createEstimateSchema = z.object({
  meta: estimateMetaSchema,
  input: estimateInputSchema,
});

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(LIMITS.maxShortLength),
  password: z.string().min(1).max(200),
});

export const createAdminSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(64)
    .regex(/^[a-z0-9._-]+$/, "Use letters, numbers, dots, dashes or underscores only"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const paintTypeInputSchema = z.object({
  id: z.string().max(64),
  name: z.string().trim().min(1, "Paint type name is required").max(LIMITS.maxNameLength),
  rateLitersPerSqm: positive,
  note: z.string().trim().max(LIMITS.maxNotesLength),
  active: z.boolean(),
  sortOrder: z.coerce.number().finite().int().min(0).max(1000),
  prices: z.record(z.string(), z.coerce.number().finite().min(0)),
});

export const configUpdateSchema = z.object({
  wastagePercent: z.coerce.number().finite().min(0).max(50),
  canSizes: z
    .array(positive.max(1000))
    .min(1, "Add at least one can size")
    .max(LIMITS.maxCanSizes)
    .refine(
      (sizes) => new Set(sizes.map((size) => String(size))).size === sizes.length,
      "Can sizes must be unique",
    ),
  paintTypes: z
    .array(paintTypeInputSchema)
    .min(1, "Add at least one paint type")
    .max(LIMITS.maxPaintTypes),
}).superRefine((data, ctx) => {
  const allowed = new Set(data.canSizes.map((size) => String(size)));
  data.paintTypes.forEach((paint, index) => {
    for (const key of Object.keys(paint.prices)) {
      if (!allowed.has(key) || !Number.isFinite(Number(key))) {
        ctx.addIssue({
          code: "custom",
          path: ["paintTypes", index, "prices", key],
          message: `Price key ${key} does not match a can size`,
        });
      }
    }
  });
});

export type ConfigUpdate = z.infer<typeof configUpdateSchema>;

export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid request";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}
