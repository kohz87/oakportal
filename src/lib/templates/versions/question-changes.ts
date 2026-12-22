import type { DetailChange } from "@/lib/diff/detail-change";
import { definitionKey } from "@/lib/templates/fields/definition-key";
import { FIELD_TYPE_LABELS } from "@/lib/templates/fields/field-type-labels";
import { isListDefinition } from "@/lib/templates/fields/is-list-definition";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { isRecord } from "@/lib/db/is-record";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { changeOf } from "./change-of";

// The questions a template asks that were added, removed, or given another type or other choices. Values that come from the company
// record are not questions.
export function questionChanges(before: unknown, after: unknown): DetailChange[] {
  const read = (placeholders: unknown) => {
    const keys = (Array.isArray(placeholders) ? placeholders : []).flatMap((entry) => {
      const key = isRecord(entry) && !isListDefinition(entry) ? definitionKey(entry) : null;
      return key && !isCompanyDerivedKey(key) ? [key] : [];
    });
    return new Map(readFieldSpecs(placeholders, [...new Set(keys)]).map((spec) => [spec.key, spec]));
  };
  const describe = (spec: { type: keyof typeof FIELD_TYPE_LABELS; choices: { label: string }[]; documentYear?: true } | undefined) =>
    spec ? FIELD_TYPE_LABELS[spec.type] + (spec.choices.length > 0 ? ": " + spec.choices.map((choice) => choice.label).join(", ") : "") + (spec.documentYear ? " · holds the financial year" : "") : null;
  const old = read(before);
  const now = read(after);
  return [...new Set([...now.keys(), ...old.keys()])].flatMap((key) =>
    changeOf("Question “" + (now.get(key) ?? old.get(key))!.label + "”", describe(old.get(key)), describe(now.get(key))),
  );
}
