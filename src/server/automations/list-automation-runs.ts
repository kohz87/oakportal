import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadAutomation } from "./load-automation";
import { runOutcome, type RunOutcome } from "./run-outcome";
import { runsListSchema } from "./schemas";
import { runsWhere } from "./runs-where";
import { skipReasonOf } from "./skip-reason-of";

export interface RunListItem {
  id: string;
  createdAt: Date;
  // Who caused the run (the event's actor), in plain words.
  causedBy: string;
  trigger: string;
  subjectId: string;
  formId: string | null;
  outcome: RunOutcome;
  stepStatuses: string[];
}

// One page of the run history of one automation, newest first (100 a page unless limit says otherwise), with filters for outcome and the
// first day. The order ends on the run id, so no run repeats or goes missing between pages. Reads only.
export async function listAutomationRuns(ctx: Ctx, input: unknown): Promise<RunListItem[]> {
  await requirePermission(ctx, "automations", "read");
  const args = parseOrThrow(runsListSchema, input);
  await loadAutomation(ctx, args.automationId, { includeArchived: true });
  const scoped = getScopedDb(ctx);
  const runs = await scoped.automationRun.findMany({
    where: runsWhere(args),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (args.page - 1) * args.limit,
    take: args.limit,
    select: { id: true, status: true, createdAt: true, eventId: true, definition: true },
  });
  if (runs.length === 0) return [];
  const [events, steps] = await Promise.all([
    scoped.automationEvent.findMany({
      where: { id: { in: runs.map((run) => run.eventId) } },
      select: { id: true, trigger: true, subjectId: true, formId: true, actorName: true },
    }),
    scoped.automationStepRun.findMany({ where: { runId: { in: runs.map((run) => run.id) } }, orderBy: { position: "asc" }, select: { runId: true, status: true } }),
  ]);
  const eventById = new Map(events.map((event) => [event.id, event]));
  return runs.map((run) => {
    const event = eventById.get(run.eventId);
    return {
      id: run.id,
      createdAt: run.createdAt,
      causedBy: event?.actorName ?? "Unknown",
      trigger: event?.trigger ?? "FORM_SUBMITTED",
      subjectId: event?.subjectId ?? "",
      formId: event?.formId ?? null,
      outcome: runOutcome(run.status, skipReasonOf(run.definition)),
      stepStatuses: steps.filter((step) => step.runId === run.id).map((step) => step.status),
    };
  });
}
