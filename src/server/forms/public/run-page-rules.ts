import { applyDynamicOptions, type DynamicRoot } from "./apply-dynamic-options";
import { applyEntryRules, type RuleSection } from "./apply-entry-rules";
import { applyFieldRules, type RuleRoot } from "./apply-field-rules";
import { applyOptionRules } from "./apply-option-rules";
import type { RuleField } from "../rules/prune-hidden-answers";

// One pass of the page's browser rules, in the order the page runs them: the questions of the form, then the questions inside each
// entry (which only touch the entry wrappers), then the choices of the dropdowns fed by a section, then the choices that have their
// own show rule. Running field rules again after the entry rules would show the entry wrappers again, so it is not done: the field
// rules already read each entry as the server does. known holds saved answers of other pages (see applyFieldRules). Returns the
// keys of the questions the field rules hide, and of the section questions no entry shows.
export function runPageRules(
  root: RuleRoot & DynamicRoot,
  input: {
    fields: readonly RuleField[];
    keptKeys: readonly string[];
    known?: Readonly<Record<string, unknown>>;
    sections: readonly RuleSection[];
    dropdowns: readonly { key: string; validation: unknown }[];
  },
): Set<string> {
  const hidden = applyFieldRules(root, input.fields, input.keptKeys, input.known);
  if (input.sections.length > 0) for (const key of applyEntryRules(root, input.sections, input.fields, input.keptKeys, input.known)) hidden.add(key);
  if (input.dropdowns.length > 0) applyDynamicOptions(root, input.dropdowns);
  applyOptionRules(root, input.fields, input.keptKeys, input.known);
  return hidden;
}
