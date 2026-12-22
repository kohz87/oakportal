// Limits for the automation runner. A step is tried this many times (waits between tries grow from one minute, capped at an hour) before it goes to Needs attention.
export const STEP_MAX_ATTEMPTS = 5;
export const EVENT_MAX_ATTEMPTS = 5;
export const STEP_BACKOFF_BASE_MS = 60 * 1000;
export const STEP_BACKOFF_CAP_MS = 60 * 60 * 1000;
// How long a worker holds a step or an event. A worker that dies loses its claim when this runs out.
export const AUTOMATION_LEASE_MS = 15 * 60 * 1000;
export const EVENT_BATCH_SIZE = 20;
export const STEP_BATCH_SIZE = 20;
// Passes over the due steps in one job run, so a short chain of steps can finish within one minute.
export const RUN_PASSES = 3;
// Once one job run has spent this long, it starts no new steps beyond one per workspace; the next job picks the rest up.
export const RUN_BUDGET_MS = 5 * 60 * 1000;
