import { automationRunScope } from "./automation-run-scope";

// The id of the automation run this code is running inside, or null outside any step. Reads the async scope, not the ctx,
// so a service that builds its own fresh system ctx inside a step is still covered.
export function currentAutomationRunId(): string | null {
  return automationRunScope.getStore()?.runId ?? null;
}
