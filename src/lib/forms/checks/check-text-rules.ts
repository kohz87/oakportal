// Checks typed text against a question's text rules, in Oakcloud's order, and returns the plain message for the first break
// (or null). Empty rule strings are ignored, the checks are case-sensitive, and length counts UTF-16 units like the browser.
// A partial draft skips the rules an unfinished answer would fail: the minimum, the start, the contents and the end.
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { charactersText } from "./characters-text";

export function checkTextRules(rules: FieldValidation, text: string, partial?: boolean): string | null {
  // A space at the start of "starts with" or the end of "ends with" is ignored: the answer is trimmed when it is saved, so it could never be met.
  if (text.trim() === "") return null;
  if (!partial && typeof rules.minLength === "number" && text.length < rules.minLength) {
    return "Use at least " + charactersText(rules.minLength) + ".";
  }
  if (typeof rules.maxLength === "number" && text.length > rules.maxLength) {
    return "Use at most " + charactersText(rules.maxLength) + ".";
  }
  if (!partial && typeof rules.startsWith === "string" && rules.startsWith !== "" && !text.startsWith(rules.startsWith.trimStart())) {
    return 'Start with "' + rules.startsWith + '".';
  }
  if (!partial && typeof rules.containsText === "string" && rules.containsText !== "" && !text.includes(rules.containsText)) {
    return 'Include "' + rules.containsText + '".';
  }
  if (typeof rules.notContainsText === "string" && rules.notContainsText !== "" && text.includes(rules.notContainsText)) {
    return 'Leave out "' + rules.notContainsText + '".';
  }
  if (!partial && typeof rules.endsWith === "string" && rules.endsWith !== "" && !text.endsWith(rules.endsWith.trimEnd())) {
    return 'End with "' + rules.endsWith + '".';
  }
  return null;
}
