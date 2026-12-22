import { z } from "zod";

// An empty query lists the register by name; a typed one needs at least two characters. page counts from 1; sort is a column key and direction
// (searchAcraEntities ignores a key that is not sortable).
export const acraSearchSchema = z.object({
  query: z
    .string()
    .trim()
    .max(100)
    .refine((value) => value.length === 0 || value.length >= 2, "Type at least 2 characters."),
  page: z.number().int().min(1).max(100000).default(1),
  sort: z.object({ key: z.string().max(60), dir: z.enum(["asc", "desc"]) }).optional(),
});
