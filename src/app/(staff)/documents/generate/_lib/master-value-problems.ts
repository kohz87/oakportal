import { ownValue } from "@/lib/own-value";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { timeKeyProblem } from "@/lib/time/time-key-problem";

// What is wrong with the shared values typed so far, by key, in plain words. A blank value is not a problem here (the review step
// lists what is missing). A value typed in a time box that is not a time of day is: "abc" must never reach a document as the time. So
// is a value that does not suit the type the template sets (a type only guessed from the name never refuses).
// The server makes the same checks when the batch starts.
export function masterValueProblems(specs: readonly FieldSpec[], values: Readonly<Record<string, string>>): Record<string, string> {
  const problems: Record<string, string> = {};
  for (const spec of specs) {
    const value = ownValue(values, spec.key) ?? "";
    const problem = fieldValueProblem(spec, value) ?? timeKeyProblem(spec.key, value);
    if (problem) problems[spec.key] = problem;
  }
  return problems;
}
