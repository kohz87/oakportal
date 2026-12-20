import { pruneHiddenAnswers, type RuleField } from "../rules/prune-hidden-answers";
import { readRuleAnswers, type RuleControl } from "./read-rule-answers";

export interface RuleRoot {
  querySelectorAll(selector: string): ArrayLike<unknown>;
}

// Shows or hides the questions of a public form in the browser, with the same rules the server applies. A hidden question
// is hidden and disabled, so its controls are not posted and it is not required. known holds saved answers of questions that
// are on other pages of a paged form: they sit under what the page's own controls say, so a rule that reads an earlier
// page still works (a hidden question's default has no box, so it comes in here too). Returns the keys of the questions the rules hide.
export function applyFieldRules(root: RuleRoot, fields: readonly RuleField[], keptKeys: readonly string[], known: Readonly<Record<string, unknown>> = {}): Set<string> {
  const controls = Array.from(root.querySelectorAll("input, select, textarea")) as RuleControl[];
  const answers = { ...known, ...readRuleAnswers(controls, fields, new Set(keptKeys)) };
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
  return hidden;
}
