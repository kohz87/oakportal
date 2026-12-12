import { pruneHiddenAnswers, type RuleField } from "../rules/prune-hidden-answers";
import { readRuleAnswers, type RuleControl } from "./read-rule-answers";

export interface RuleRoot {
  querySelectorAll(selector: string): ArrayLike<unknown>;
}

// Shows or hides the questions of a public form in the browser, with the same rules the server applies. A hidden question
// is hidden and disabled, so its controls are not posted and it is not required.
export function applyFieldRules(root: RuleRoot, fields: readonly RuleField[], keptKeys: readonly string[]): void {
  const controls = Array.from(root.querySelectorAll("input, select, textarea")) as RuleControl[];
  const answers = readRuleAnswers(controls, fields, new Set(keptKeys));
  const { hidden } = pruneHiddenAnswers(fields, answers);
  const wrappers = Array.from(root.querySelectorAll("fieldset[data-rule-key]")) as {
    getAttribute(name: string): string | null;
    hidden: boolean;
    disabled: boolean;
  }[];
  for (const wrapper of wrappers) {
    const isHidden = hidden.has(wrapper.getAttribute("data-rule-key") ?? "");
    wrapper.hidden = isHidden;
    wrapper.disabled = isHidden;
  }
}
