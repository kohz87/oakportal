import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { runOutcome, type RunOutcome } from "./run-outcome";
import { skipReasonOf } from "./skip-reason-of";

export interface ResponseRun {
  id: string;
  automationName: string;
  createdAt: Date;
  outcome: RunOutcome;
}

// The runs made for one form response, newest first (at most 20), for the response page. Empty without permission to read automations.
export async function listResponseRuns(ctx: Ctx, submissionId: string): Promise<ResponseRun[]> {
  if (!(await hasPermission(ctx, "automations", "read"))) return [];
  const scoped = getScopedDb(ctx);
  const events = await scoped.automationEvent.findMany({ where: { trigger: "FORM_SUBMITTED", subjectId: submissionId }, select: { id: true } });
  if (events.length === 0) return [];
  const runs = await scoped.automationRun.findMany({
    where: { eventId: { in: events.map((event) => event.id) } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 20,
    select: { id: true, automationId: true, createdAt: true, status: true, definition: true },
  });
  const automations = await scoped.automation.findMany({ where: { id: { in: runs.map((run) => run.automationId) } }, select: { id: true, name: true } });
  const names = new Map(automations.map((automation) => [automation.id, automation.name]));
  return runs.map((run) => ({
    id: run.id,
    automationName: names.get(run.automationId) ?? "Automation",
    createdAt: run.createdAt,
    outcome: runOutcome(run.status, skipReasonOf(run.definition)),
  }));
}
