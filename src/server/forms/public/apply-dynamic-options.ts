import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { repeatDropdownOptions } from "@/server/forms/repeat/repeat-dropdown-options";
import type { RuleControl } from "./read-rule-answers";
import { readEntriesOf } from "./read-entries-of";

// The browser side of a dropdown whose choices come from a repeating section: it rebuilds the choices from the names typed
// in the entries. The server draws the same choices on the first render, so with no script the page is still right.
export interface DynamicSelect {
  value: string;
  dataset?: Record<string, string | undefined>;
  replaceChildren(...nodes: unknown[]): void;
}

export interface DynamicRoot {
  querySelectorAll(selector: string): ArrayLike<unknown>;
  querySelector(selector: string): unknown;
  createOption(value: string, label: string): unknown;
}

export function applyDynamicOptions(root: DynamicRoot, dropdowns: readonly { key: string; validation: unknown }[]): void {
  const controls = Array.from(root.querySelectorAll("input, select, textarea")) as RuleControl[];
  for (const dropdown of dropdowns) {
    const validation = readFieldValidation(dropdown.validation);
    const sourceKeys = [validation.optionsFromRepeatFieldKey, validation.optionsFromRepeatFieldIdKey, validation.optionsFromRepeatKindKey, ...validation.optionsFromRepeatRoleKeys];
    const answers: Record<string, unknown> = {};
    for (const key of sourceKeys) if (key) answers[key] = readEntriesOf(controls, key);
    const options = repeatDropdownOptions(dropdown.validation, answers);
    if (options === null) continue;
    const select = root.querySelector('select[name="answer:' + dropdown.key + '"]') as DynamicSelect | null;
    if (!select) continue;
    const current = select.value;
    select.replaceChildren(root.createOption("", "Choose one"), ...options.map((option) => root.createOption(option.value, option.label)));
    // A choice whose name is being retyped comes back when the name does: it is remembered while its option is gone.
    const has = (value: string) => options.some((option) => option.value === value);
    const wanted = select.dataset?.wanted ?? "";
    if (current !== "" && has(current)) {
      select.value = current;
      if (select.dataset) select.dataset.wanted = "";
    } else if (current !== "") {
      select.value = "";
      if (select.dataset) select.dataset.wanted = current;
    } else if (wanted !== "" && has(wanted)) {
      select.value = wanted;
      if (select.dataset) select.dataset.wanted = "";
    } else {
      select.value = "";
    }
  }
}
