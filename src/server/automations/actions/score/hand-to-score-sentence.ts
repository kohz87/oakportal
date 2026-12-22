import { taskStepNumberOfWhat } from "./task-step-number-of-what";

// One plain sentence for "What this will do": what is handed over. It says when the step will not run, because of client contact.
export function handToScoreSentence(config: Record<string, unknown>): string {
  const what = typeof config.what === "string" ? config.what : "";
  const stepNumber = taskStepNumberOfWhat(what);
  const target =
    what === "company"
      ? "the company"
      : what === "intake_item"
        ? "the intake item"
        : what === "finalised_vault_copy"
          ? "the finalised vault copy"
          : stepNumber !== null
            ? "the task from step " + String(stepNumber)
            : "a record";
  return "Then hand " + target + " to Score, with your instruction. This does not run while Score may contact clients without approval.";
}
