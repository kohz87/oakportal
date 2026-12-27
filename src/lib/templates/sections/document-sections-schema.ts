import { z } from "zod";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { isAddedSection } from "./is-added-section";
import { SECTION_USES, sectionIdSchema } from "./oak-node-schemas";

const id = sectionIdSchema.refine(isAddedSection, "This section's id is not valid.");

// A section somebody added to one document: one of the library, by its reference name, whose words the server reads itself, or one they wrote. A scope of work is only ever of the library.
// once: the heading of one that is for each person prints once, above what each of them gets. One that was added before that was possible has a heading for each, and stays so.
export const addedSectionSchema = z.union([
  z.strictObject({ id, library: z.string().min(1).max(200), once: z.literal(true).optional() }),
  z.strictObject({
    id,
    own: z.strictObject({ name: z.string().trim().min(1).max(200), category: z.enum([SECTION_KINDS.ordinary.category, SECTION_KINDS.resolution.category]), wording: z.string().max(20_000, "The wording is too long."), use: z.enum(SECTION_USES) }),
  }),
]);

// The sections of one document where they are not simply its template's: their order, and those added to it. Only an added one that the order names is in the document, so one that Undo took back can
// stay here for when it is done again. Without an order the template's own holds.
export const documentSectionsSchema = z.strictObject({ order: z.array(sectionIdSchema).max(1000), added: z.array(addedSectionSchema).max(300) });

export type AddedSection = z.infer<typeof addedSectionSchema>;
export type DocumentSections = z.infer<typeof documentSectionsSchema>;
