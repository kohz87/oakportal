import { isRecord } from "@/lib/db/is-record";
import { fieldDefinitionsSchema, type FieldDefinition } from "./field-definition-schema";

// The fields made in this text; none for a text from before there were any. Damaged ones are never saved (definitions-problem.ts), and count as none.
export function readDefinitions(doc: unknown): FieldDefinition[] {
  const parsed = fieldDefinitionsSchema.safeParse(isRecord(doc) && isRecord(doc.attrs) ? doc.attrs.fields : null);
  return parsed.success ? parsed.data : [];
}
