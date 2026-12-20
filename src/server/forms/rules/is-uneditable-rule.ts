// True for a rule that is there (not "none") but cannot be shown in the editor: an imported or malformed rule the model
// cannot hold. The builder keeps it read-only, and a plain save may not overwrite it without Replace.
import { classifyFieldRule } from "./classify-field-rule";
import { readConditionGroups } from "./read-condition-groups";

export function isUneditableRule(raw: unknown): boolean {
  return classifyFieldRule(raw) !== "none" && readConditionGroups(raw) === null;
}
