import { ValidationError } from "@/lib/errors";
import { isImportedRule } from "./is-imported-rule";

// Keeps an imported rule unless the person asks to replace it. Removing it has its own action, so a plain save cannot clear it.
export function assertImportedRuleKept(stored: unknown, next: unknown, replaceRule: boolean | undefined): void {
  if (next === undefined || !isImportedRule(stored)) return;
  if (next === null) throw new ValidationError("Use Remove rule to remove the imported rule.");
  if (!replaceRule) throw new ValidationError("This question has an imported rule. Choose Replace first so it is not lost.");
}
