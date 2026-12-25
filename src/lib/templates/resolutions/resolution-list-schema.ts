import { z } from "zod";

export const MAX_RESOLUTIONS = 100;

const id = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, "This resolution's id is not valid.");
// Limits against abuse: the boxes on the page are shorter, and a text of before the list is never cut.
const heading = z.string().trim().max(5000, "A heading is too long.");
// Left out while it is on, so that a list nobody switched reads as it was written.
const on = z.literal(false).optional();

// One numbered resolution: the wording of a standard clause (its partial), or wording of its own. copy: which one it is of the resolutions from the same clause, from the second
// on. A copy has questions of its own (copy-clause.ts), and keeps its number when another one is taken out, so no answer moves.
export const resolutionItemSchema = z.discriminatedUnion("kind", [
  z.strictObject({ id, kind: z.literal("PARTIAL"), heading, partialId: z.string().min(1).max(64), copy: z.number().int().min(2).max(99).optional(), on }),
  z.strictObject({ id, kind: z.literal("CUSTOM"), heading, body: z.string().max(20_000, "The wording is too long."), on }),
]);

// The resolutions of one document in the order they are numbered, and the subject line above them.
export const resolutionListSchema = z.strictObject({
  // As it is typed, with a space at its end: start-resolutions.ts takes that off.
  subject: z.string().max(5000, "A subject line is too long."),
  items: z
    .array(resolutionItemSchema)
    .max(MAX_RESOLUTIONS, "A document has at most " + MAX_RESOLUTIONS + " resolutions.")
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length, "Two resolutions have the same id."),
});

export type ResolutionItem = z.infer<typeof resolutionItemSchema>;
export type ResolutionList = z.infer<typeof resolutionListSchema>;
