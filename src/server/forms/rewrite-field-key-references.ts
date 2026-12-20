import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { rewriteRuleKey } from "./rules/rewrite-rule-key";

// Validation keys that hold one answer key, and the ones that hold a list of answer keys or a conditional date offset.
const KEY_FIELDS = [
  "minDateFieldKey",
  "maxDateFieldKey",
  "repeatTotalFieldKey",
  "optionsFromRepeatFieldKey",
  "optionsFromRepeatKindKey",
  "optionsFromRepeatFieldIdKey",
] as const;
const KEY_LIST_FIELDS = ["optionsFromRepeatRoleKeys", "repeatSummaryFieldKeys"] as const;
const WHEN_FIELDS = ["minDateOffsetDaysWhen", "maxDateOffsetDaysWhen"] as const;

// Every place a question refers to another question's answer key, with the key renamed. Returns only the columns that changed.
export function rewriteFieldKeyReferences(
  field: { condition: unknown; options: unknown; validation: unknown },
  oldKey: string,
  newKey: string,
): { condition?: unknown; options?: unknown; validation?: unknown } {
  const out: { condition?: unknown; options?: unknown; validation?: unknown } = {};
  const sameAs = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const renameKey = (value: unknown) => (value === oldKey ? newKey : value);
  const renameInTemplate = (text: string) =>
    text.replace(/\[([^\]]*)\]/g, (token: string, name: string) => (name.toLowerCase() === oldKey.toLowerCase() ? "[" + newKey + "]" : token));
  // Option conditions, at any depth of child options, and the choices of an object-shaped options column.
  const walkOption = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walkOption);
    if (!node || typeof node !== "object") return node;
    const record: Record<string, unknown> = { ...(node as Record<string, unknown>) };
    if ("condition" in record) record.condition = rewriteRuleKey(record.condition, oldKey, newKey);
    if ("childOptions" in record) record.childOptions = walkOption(record.childOptions);
    if ("choices" in record) record.choices = walkOption(record.choices);
    return record;
  };

  const condition = rewriteRuleKey(field.condition, oldKey, newKey);
  if (!sameAs(condition, field.condition)) out.condition = condition;

  const options = walkOption(field.options);
  if (!sameAs(options, field.options)) out.options = options;

  const validation: Record<string, unknown> = { ...asJsonRecord(field.validation) };
  for (const name of KEY_FIELDS) validation[name] = renameKey(validation[name]);
  for (const name of KEY_LIST_FIELDS) {
    if (Array.isArray(validation[name])) validation[name] = (validation[name] as unknown[]).map(renameKey);
  }
  for (const name of WHEN_FIELDS) {
    const when = asJsonRecord(validation[name]);
    if (when.fieldKey === oldKey) validation[name] = { ...when, fieldKey: newKey };
  }
  if (typeof validation.uploadFileNameTemplate === "string") {
    validation.uploadFileNameTemplate = renameInTemplate(validation.uploadFileNameTemplate);
  }
  if (!sameAs(validation, asJsonRecord(field.validation))) out.validation = validation;

  return out;
}
