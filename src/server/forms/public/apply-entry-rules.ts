import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import type { RuleField } from "../rules/prune-hidden-answers";
import { readRuleAnswers, type RuleControl } from "./read-rule-answers";
import type { RuleRoot } from "./apply-field-rules";
import { hiddenEntryKeys } from "./hidden-entry-keys";

export interface RuleSection {
  startKey: string;
  fields: readonly { key: string; type: string; inputType?: string | null; condition?: unknown }[];
}

// Shows or hides the questions inside each entry of a repeating section, in the browser, with the rules the server applies.
// known holds saved answers of other pages (see applyFieldRules). Run after applyFieldRules: it only touches the entry wrappers (keys with a "#"), so the two never fight over one wrapper.
export function applyEntryRules(root: RuleRoot, sections: readonly RuleSection[], topFields: readonly RuleField[], keptKeys: readonly string[], known: Readonly<Record<string, unknown>> = {}): void {
  const controls = Array.from(root.querySelectorAll("input, select, textarea")) as RuleControl[];
  // Saved answers of other pages and the defaults of hidden questions sit under what the page shows, as for the field rules.
  const topAnswers = { ...known, ...readRuleAnswers(controls, topFields, new Set(keptKeys)) };
  const wrappers = Array.from(root.querySelectorAll("fieldset[data-rule-key]")) as { getAttribute(name: string): string | null; hidden: boolean; disabled: boolean }[];
  // One pass over every section first, then one write to the wrappers: a section's pass must never undo another section's.
  const hidden = new Set<string>();
  const ruled = new Set<string>();
  for (const section of sections) {
    const countControl = controls.find((control) => control.name === "repeat:" + section.startKey);
    const count = countControl ? parseInt(countControl.value, 10) : 0;
    if (!Number.isFinite(count) || count < 1) continue;
    const answers: Record<string, unknown> = { ...topAnswers };
    for (const member of section.fields) {
      ruled.add(member.key);
      answers[member.key] = Array.from({ length: count }, (_, entry) => {
        const key = entryFieldKey(member.key, entry);
        return readRuleAnswers(controls, [{ key, type: member.type }], new Set())[key];
      });
    }
    for (const key of hiddenEntryKeys(section.fields as RuleField[], answers, count)) hidden.add(key);
  }
  for (const wrapper of wrappers) {
    const key = wrapper.getAttribute("data-rule-key") ?? "";
    if (!key.includes("#") || !ruled.has(key.slice(0, key.lastIndexOf("#")))) continue;
    wrapper.hidden = hidden.has(key);
    wrapper.disabled = hidden.has(key);
  }
}
