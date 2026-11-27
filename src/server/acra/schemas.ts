import { z } from "zod";

// An empty query lists the first entities by name; a typed one needs at least two characters.
export const acraSearchSchema = z.object({
  query: z
    .string()
    .trim()
    .max(100)
    .refine((value) => value.length === 0 || value.length >= 2, "Type at least 2 characters."),
});
