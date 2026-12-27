import { isRecord } from "@/lib/db/is-record";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { definitionSpec } from "./definition-spec";
import { fieldDefinitionsSchema } from "./field-definition-schema";

// Why the fields made in a text cannot be saved, or null. No two have one key, and none has the key of something the records fill in.
export function definitionsProblem(doc: unknown): string | null {
  const fields = isRecord(doc) && isRecord(doc.attrs) ? doc.attrs.fields : null;
  if (fields == null) return null;
  const parsed = fieldDefinitionsSchema.safeParse(fields);
  if (!parsed.success) return "One of the fields made in this text is not valid. Change it, or remove it.";
  const seen = new Set<string>();
  for (const one of parsed.data) {
    if (seen.has(one.key) || isCompanyDerivedKey(one.key)) return "The field “" + one.label + "” has the place of another one. Remove it and make it again.";
    seen.add(one.key);
    if (one.type === "choice" && !one.options?.length) return "The field “" + one.label + "” is a choice without anything to choose from.";
    const problem = one.usual === undefined ? null : fieldValueProblem(definitionSpec(one), one.usual);
    if (problem) return "The usual answer of the field “" + one.label + "”: " + problem;
  }
  return null;
}
