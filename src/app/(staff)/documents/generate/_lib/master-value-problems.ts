import { timeKeyProblem } from "@/lib/time/time-key-problem";

// What is wrong with the shared values typed so far, by key, in plain words. A blank value is not a problem here (the review step
// lists what is missing); a value typed in a time box that is not a time of day is: "abc" must never reach a document as the time.
// The server makes the same check when the batch starts (see startGenerationBatchSchema).
export function masterValueProblems(keys: readonly string[], values: Readonly<Record<string, string>>): Record<string, string> {
  const problems: Record<string, string> = {};
  for (const key of keys) {
    const problem = timeKeyProblem(key, values[key] ?? "");
    if (problem) problems[key] = problem;
  }
  return problems;
}
