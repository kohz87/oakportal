import type { AutomationEvent } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { loadCompanyFacts } from "../facts/load-company-facts";
import { loadDocumentFacts } from "../facts/load-document-facts";
import { loadEnvelopeFacts } from "../facts/load-envelope-facts";
import { loadFormSubmissionFacts } from "../facts/load-form-submission-facts";
import { effectKeyFor } from "./effect-key";
import { idForEffect } from "./id-for-effect";
import { laterOfNow } from "./later-of-now";
import { planEventRuns, type PlanAutomation } from "./plan-event-runs";
import { runIdForEvent } from "./run-id-for-event";
import { skipAutomationEvent } from "./skip-automation-event";

const GONE_TEXT = "The response, envelope, document or company this came from no longer exists.";

// Turns one claimed event into runs. In one transaction: the event is marked DONE (or SKIPPED for the loop guard), and a run is written for each
// listening automation with its step runs. A repeat cannot make a second run (the run id is derived from the event and automation, and skipDuplicates).
// Returns "lost" when the claim was taken over before the write; nothing is written then.
export async function matchAutomationEvent(ctx: Ctx, event: AutomationEvent, now: Date): Promise<"matched" | "lost"> {
  const scoped = getScopedDb(ctx);
  let originAutomationName: string | null = null;
  if (event.originRunId) {
    const origin = await scoped.automationRun.findFirst({ where: { id: event.originRunId }, select: { automationId: true } });
    const source = origin ? await scoped.automation.findFirst({ where: { id: origin.automationId }, select: { name: true } }) : null;
    originAutomationName = source?.name ?? null;
  }
  // "Re-run AI review" runs only the AI review: the one automation that has it, and only that step.
  const rerun = event.eventKey.startsWith("rerun:");
  const listening = event.originRunId
    ? []
    : await scoped.automation.findMany({
        where: { trigger: event.trigger, status: "ENABLED", deletedAt: null, ...(event.formId ? { formId: event.formId } : {}) },
      });
  // Read apart from the automations: the scoped client refuses relation includes.
  const allSteps = listening.length > 0
    ? await scoped.automationStep.findMany({
        where: { automationId: { in: listening.map((automation) => automation.id) }, ...(rerun ? { actionType: "AI_REVIEW" as const } : {}) },
        orderBy: { position: "asc" },
      })
    : [];
  const automations = rerun ? listening.filter((automation) => allSteps.some((step) => step.automationId === automation.id)) : listening;

  let facts: Record<string, unknown> = {};
  let labels: Record<string, string> = {};
  if (!event.originRunId && automations.length > 0) {
    const loaded: { facts: Record<string, unknown>; labels?: Record<string, string> } | null =
      event.trigger === "FORM_SUBMITTED"
        ? await loadFormSubmissionFacts(ctx, event.subjectId)
        : event.trigger === "ENVELOPE_COMPLETED"
          ? await loadEnvelopeFacts(ctx, event.subjectId)
          : event.trigger === "DOCUMENT_FINALISED"
            ? await loadDocumentFacts(ctx, event.subjectId)
            : await loadCompanyFacts(ctx, event.subjectId);
    if (loaded === null) {
      return (await skipAutomationEvent(ctx, event, GONE_TEXT, laterOfNow(now))) === "done" ? "matched" : "lost";
    }
    facts = loaded.facts;
    labels = loaded.labels ?? {};
  }

  const planAutomations: PlanAutomation[] = automations.map((automation) => ({
    id: automation.id,
    name: automation.name,
    status: automation.status,
    trigger: automation.trigger,
    formId: automation.formId,
    enabledAt: automation.enabledAt,
    conditions: automation.conditions,
  }));
  const plan = planEventRuns(
    { trigger: event.trigger, formId: event.formId, occurredAt: event.occurredAt, originRunId: event.originRunId, originAutomationName },
    planAutomations,
    facts,
    labels,
  );

  // One present time for the match, so a run is never finished before it was created (the pass read `now` earlier).
  const at = laterOfNow(now);
  return scoped.$transaction(async (tx) => {
    const done = await tx.automationEvent.updateMany({
      where: { id: event.id, claimToken: event.claimToken, status: "PROCESSING" },
      data: plan.kind === "caused-by"
        ? { status: "SKIPPED", matchedAt: at, lastError: plan.reason, claimToken: null, leaseExpiresAt: null }
        : { status: "DONE", matchedAt: at, lastError: null, claimToken: null, leaseExpiresAt: null },
    });
    if (done.count !== 1) return "lost" as const;
    if (plan.kind === "caused-by") return "matched" as const;

    const byId = new Map(automations.map((automation) => [automation.id, automation]));
    for (const planned of plan.runs) {
      const automation = byId.get(planned.automationId);
      if (!automation) continue;
      const runId = runIdForEvent(event.workspaceId, event.id, automation.id);
      const steps = allSteps.filter((step) => step.automationId === automation.id).map((step) => ({ position: step.position, actionType: step.actionType, config: step.config }));
      const status = !planned.conditionsMet ? "SKIPPED" : steps.length === 0 ? "SUCCEEDED" : "RUNNING";
      const definition = { revision: automation.revision, conditions: automation.conditions, steps, skipReason: planned.skipReason };
      await tx.automationRun.createMany({
        data: [
          {
            id: runId,
            workspaceId: event.workspaceId,
            automationId: automation.id,
            eventId: event.id,
            automationRevision: automation.revision,
            definition: toInputJson(definition),
            facts: toInputJson(facts),
            status,
            createdAt: at,
            finishedAt: status === "RUNNING" ? null : at,
          },
        ],
        skipDuplicates: true,
      });
      if (planned.conditionsMet && steps.length > 0) {
        await tx.automationStepRun.createMany({
          data: steps.map((step) => {
            const effectKey = effectKeyFor(event.workspaceId, runId, step.position);
            return {
              id: idForEffect(effectKey, "stepRun"),
              workspaceId: event.workspaceId,
              runId,
              position: step.position,
              actionType: step.actionType,
              effectKey,
              createdAt: at,
              availableAt: now,
            };
          }),
          skipDuplicates: true,
        });
      }
    }
    return "matched" as const;
  });
}
