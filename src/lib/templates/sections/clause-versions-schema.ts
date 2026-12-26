import { z } from "zod";

// The standard clauses that were current when a template (or clause) version was stored: the clauseVersions column. Named by id as well,
// because a clause can be purged and another made with the same name, whose versions start at 1 again.
export const clauseVersionsSchema = z
  .array(z.strictObject({ partialId: z.string().min(1).max(64), name: z.string().min(1).max(100), version: z.int().min(1) }))
  .refine((list) => new Set(list.map((entry) => entry.partialId)).size === list.length, "A section is listed twice.");

export type ClauseVersions = z.infer<typeof clauseVersionsSchema>;
