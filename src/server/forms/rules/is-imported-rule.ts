import { parseFieldCondition } from "../parse-field-condition";
import { classifyFieldRule } from "./classify-field-rule";

// True for a rule that came from Oakcloud (or is malformed) and so is not Oakportal's own simple condition. These rules
// are kept on save unless the person replaces or removes them on purpose.
export function isImportedRule(raw: unknown): boolean {
  return classifyFieldRule(raw) !== "none" && parseFieldCondition(raw) === null;
}
