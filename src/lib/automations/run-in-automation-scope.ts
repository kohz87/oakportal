import { automationRunScope } from "./automation-run-scope";

// Runs fn with runId as the current automation run. Everything fn starts, awaited or not, sees the same run id.
export function runInAutomationScope<T>(runId: string, fn: () => Promise<T>): Promise<T> {
  return automationRunScope.run({ runId }, fn);
}
