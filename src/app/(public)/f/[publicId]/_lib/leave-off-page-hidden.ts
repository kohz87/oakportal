import { readInputType } from "@/lib/forms/input-type";
import { ruleFieldKeys } from "@/server/forms/rules/rule-field-keys";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

// The fields of a page that stay on it. A question a rule hides because of an answer on another page is left off (without
// script nothing would hide it); so is a repeating section whose start is left off, with everything up to its end.
export function leaveOffPageHidden(fields: readonly PublicFormField[], hidden: ReadonlySet<string>): PublicFormField[] {
  const onPage = new Set(fields.map((field) => field.key));
  const kept: PublicFormField[] = [];
  let skipping = false;
  for (const field of fields) {
    const input = readInputType(field.inputType);
    if (skipping) {
      if (input === "repeat_end") skipping = false;
      continue;
    }
    const keys = ruleFieldKeys(field.condition);
    const away = hidden.has(field.key) && keys.length > 0 && keys.every((key) => !onPage.has(key));
    if (away) {
      if (input === "repeat_start") skipping = true;
      continue;
    }
    kept.push(field);
  }
  return kept;
}
