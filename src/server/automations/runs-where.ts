import { dateRangeBounds } from "@/server/forms/responses/date-range-bounds";

const STATUS_FOR_OUTCOME = {
  done: "SUCCEEDED",
  skipped: "SKIPPED",
  attention: "NEEDS_ATTENTION",
  dismissed: "DISMISSED",
  running: "RUNNING",
} as const;

// The filter of the run history, shared by the list and its count so the pager's total is always the list's own: one automation, an
// outcome (all by default) and the first day.
export function runsWhere(args: { automationId: string; outcome?: keyof typeof STATUS_FOR_OUTCOME | "all"; since?: string }) {
  const outcome = args.outcome ?? "all";
  return {
    automationId: args.automationId,
    ...(outcome === "all" ? {} : { status: STATUS_FOR_OUTCOME[outcome] }),
    ...(args.since ? { createdAt: { gte: dateRangeBounds(args.since, null).gte! } } : {}),
  };
}
