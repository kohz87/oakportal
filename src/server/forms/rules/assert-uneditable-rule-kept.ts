// Keeps a rule the editor cannot change unless the person asks to replace it. Removing it has its own action, so a plain save
// cannot clear it.
import { ValidationError } from "@/lib/errors";
import { isUneditableRule } from "./is-uneditable-rule";

export function assertUneditableRuleKept(stored: unknown, next: unknown, replaceRule: boolean | undefined): void {
  if (next === undefined || !isUneditableRule(stored)) return;
  if (next === null) throw new ValidationError("Use Remove rule to remove this rule.");
  if (!replaceRule) {
    throw new ValidationError("This question has a rule the editor cannot change. Use Remove rule first, then set the new rule, so the old one is not lost silently.");
  }
}
