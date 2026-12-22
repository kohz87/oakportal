import { AsyncLocalStorage } from "node:async_hooks";

// The run an automation step is executing for, carried along the async call chain. Any event written while a step runs
// is tagged with this run and never matched again (the loop guard). Set only by runInAutomationScope.
export const automationRunScope = new AsyncLocalStorage<{ runId: string }>();
