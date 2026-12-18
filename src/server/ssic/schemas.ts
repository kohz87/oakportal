import { z } from "zod";

// The 5-digit SSIC code, kept as text so a leading zero stays (for example 01111).
export const ssicCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{5}$/, "Enter the 5-digit SSIC code, for example 62011.");

export const ssicDescriptionSchema = z
  .string()
  .trim()
  .min(1, "Enter a description.")
  .max(300, "Keep the description to 300 characters or fewer.");

const ssicId = z.string().trim().min(1).max(64);

export const createSsicCodeSchema = z.object({
  code: ssicCodeSchema,
  description: ssicDescriptionSchema,
});

export const updateSsicCodeSchema = z.object({
  ssicId,
  code: ssicCodeSchema,
  description: ssicDescriptionSchema,
});

export const ssicIdSchema = z.object({ ssicId });

export const listSsicCodesSchema = z.object({
  search: z.string().trim().max(100).optional(),
  show: z.enum(["active", "archived"]).default("active"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(200).default(50),
});

export const searchSsicCodesSchema = z.object({
  q: z.string().trim().max(100),
  limit: z.number().int().min(1).max(50).default(20),
});

export const importSsicCodesSchema = z.object({
  rows: z
    .array(z.object({ code: ssicCodeSchema, description: ssicDescriptionSchema }))
    .max(5000, "Keep the file to 5,000 rows or fewer."),
});
