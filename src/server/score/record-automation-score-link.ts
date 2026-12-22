import { writeAudit } from "@/lib/audit/write-audit";
import { automationOwnerOf } from "@/lib/ctx/automation-owner-of";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isUniqueViolation } from "@/server/admin-identity/is-unique-violation";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { AutomationHandKind, AutomationHandOutcome } from "./hand-automation-to-score";
import { resourceForKind } from "./resource-for-kind";

export interface RecordAutomationLinkInput {
  claim: StepClaim;
  effectKey: string;
  kind: AutomationHandKind;
  resourceId: string;
  outcome: AutomationHandOutcome;
}

// Writes the job link of one automation step: its id comes from the effect key, its owner is the member the automation acts for, and it is
// audited under the automation's name. The transaction first holds the step (the Score call was the slow part), so a step that was taken over
// writes nothing. A link already there is kept as it is: no second row. Returns the link id.
export async function recordAutomationScoreLink(ctx: Ctx, input: RecordAutomationLinkInput): Promise<string> {
  const linkId = idForEffect(input.effectKey, "scoreJobLink");
  const owner = automationOwnerOf(ctx);
  const resource = resourceForKind(input.kind);
  const jobId = input.outcome.kind === "started" ? input.outcome.jobId : null;
  const queueId = input.outcome.kind === "queued" ? input.outcome.queueId : null;
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      await holdStepClaim(tx, input.claim);
      const existing = await tx.scoreJobLink.findFirst({ where: { id: linkId }, select: { id: true } });
      if (existing) return existing.id;
      const link = await tx.scoreJobLink.create({
        data: {
          id: linkId,
          workspaceId: ctx.workspaceId,
          kind: input.kind,
          resource,
          resourceId: input.resourceId,
          jobId,
          queueId,
          status: queueId ? "QUEUED" : "SENT",
          createdById: owner,
        },
      });
      await writeAudit(tx, ctx, {
        action: "HANDED_TO_SCORE",
        resource,
        resourceId: input.resourceId,
        summary: "Handed to Score: " + SCORE_TRIGGER_LABELS[input.kind],
        after: { jobLinkId: link.id, kind: input.kind, jobId, queueId },
      });
      return link.id;
    });
  } catch (err) {
    // A second worker wrote the same link first: the unique id lets one win, and the loser is the same hand-over.
    if (isUniqueViolation(err)) return linkId;
    throw err;
  }
}
