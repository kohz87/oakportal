import { z } from "zod";
import { FIELD_TYPES } from "@/lib/templates/fields/field-spec";
import { fieldKeySchema } from "@/lib/templates/sections/oak-node-schemas";

const TEXT = z.string().trim().min(1).max(200);

// A field somebody made while writing a template or a section, as its text keeps it (doc.attrs.fields), so that it goes wherever the text goes: drafts, versions, copies, Undo. key: what {{key}} in the
// text says; it never changes, also not when the field is renamed, and is never a name every object has by itself ("constructor"). A key that starts with "item." is asked for each person of the section it stands in. usual: the answer it starts with. optional: it may stay blank.
// A save writes it into the question list (placeholders) like the type of any other field, and that is what everybody else reads (with-definitions.ts).
export const fieldDefinitionSchema = z.strictObject({
  key: fieldKeySchema.refine((key) => !(key.replace(/^item\./, "") in Object.prototype)),
  label: TEXT,
  type: z.enum(FIELD_TYPES),
  options: z.array(z.union([TEXT, z.strictObject({ value: TEXT, label: TEXT })])).max(50).optional(),
  help: z.string().trim().min(1).max(300).optional(),
  usual: z.string().trim().min(1).max(5000).optional(),
  optional: z.literal(true).optional(),
});
export const fieldDefinitionsSchema = z.array(fieldDefinitionSchema).max(300);

export type FieldDefinition = z.output<typeof fieldDefinitionSchema>;
