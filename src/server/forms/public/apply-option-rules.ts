import type { RuleField } from "../rules/prune-hidden-answers";
import { isOptionShown } from "../choices/is-option-shown";
import { parseOptionRule } from "./parse-option-rule";
import { readRuleAnswers, type RuleControl } from "./read-rule-answers";
import type { RuleRoot } from "./apply-field-rules";
import { entryOptionAnswers } from "./entry-option-answers";
import { entryOfInputName } from "./entry-of-input-name";
import { questionOfInputName } from "./question-of-input-name";

interface OptionWrapper {
  getAttribute(name: string): string | null;
  hidden: boolean;
  querySelector(selector: string): unknown;
}

interface OptionInput {
  checked: boolean;
  disabled: boolean;
  name?: string;
}

// Shows or hides the choices that have their own show rule, in the browser. A choice inside a repeating section is judged on its own
// entry's answers, as the server does. A ticked option always stays visible, so a choice
// can be cleared. Script only: without it the server has already rendered every option.
export function applyOptionRules(root: RuleRoot, fields: readonly RuleField[], keptKeys: readonly string[], known: Readonly<Record<string, unknown>> = {}): void {
  const controls = Array.from(root.querySelectorAll("input, select, textarea")) as RuleControl[];
  const answers = { ...known, ...readRuleAnswers(controls, fields, new Set(keptKeys)) };
  const wrappers = Array.from(root.querySelectorAll("[data-option-rule]")) as OptionWrapper[];
  for (const wrapper of wrappers) {
    const rule = parseOptionRule(wrapper.getAttribute("data-option-rule"));
    if (!rule) continue;
    const input = wrapper.querySelector("input") as OptionInput | null;
    const checked = input?.checked === true;
    const locked = wrapper.getAttribute("data-option-locked") === "true";
    // A ticked choice stays visible so it can be cleared; an always-ticked one cannot be cleared, so it goes when its rule fails
    // (and comes back ticked when the rule holds again).
    const hide = (!checked || locked) && !isOptionShown(rule, entryOptionAnswers(fields, answers, questionOfInputName(input?.name), entryOfInputName(input?.name)), fields);
    wrapper.hidden = hide;
    // A choice that is always ticked stays disabled (it is posted by the server, not the browser) when it is shown again.
    if (input) {
      input.disabled = hide || locked;
      if (locked) input.checked = !hide;
    }
  }
}
