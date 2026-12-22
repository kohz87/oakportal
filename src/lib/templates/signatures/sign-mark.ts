import { z } from "zod";
import { SIGNATURE_FIELDS } from "@/lib/templates/sections/oak-node-schemas";

// What one line of a printed signature block is for. key never changes for a document: the section, the person, which block of theirs it is and
// the line. person is who signs, when the block stands in a section printed for each person.
export const signMarkSchema = z.strictObject({
  key: z.string().min(1).max(300),
  field: z.enum(SIGNATURE_FIELDS),
  role: z.string().max(1000),
  person: z.strictObject({ key: z.string(), name: z.string() }).nullable(),
});

export type SignMark = z.infer<typeof signMarkSchema>;

// Who a signature block of the document is for: the first part of its lines' keys, and the person.
export type SignPlace = { key: string; person: SignMark["person"] };
