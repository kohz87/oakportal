import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toJsonOrDbNull } from "@/server/forms/to-json-or-db-null";
import { loadLiveFieldValues } from "./appliers/load-live-field-values";
import { sameLiveValue } from "./appliers/same-live-value";
import { stoppedStepActorName } from "./stopped-step-actor-name";
import { isAutoClaimLive } from "./is-auto-claim-live";
import { mergeApplyResult } from "./merge-apply-result";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { withAutoApplyMarks } from "./with-auto-apply-marks";

// Settles the fields a step claimed and never finished (it stopped, ran out of tries, was dismissed or archived). A field the record
// already holds is marked filled in; the others are undecided again. An item with every field filled in is closed as applied, since the
// screen has nothing left to apply. It commits on its own, before a person's action or view, so a refusal of that action keeps it.
export async function settleStaleAutoClaim(ctx: Ctx, proposalId: string): Promise<void> {
  const scoped = getScopedDb(ctx);
  const seen = await scoped.proposal.findFirst({ where: { id: proposalId } });
  if (!seen || seen.status !== "PENDING") return;
  const claim = readAutoApplyMarks(seen.changes).claim;
  if (!claim) return;
  const claimed = await scoped.proposalField.findMany({ where: { proposalId, id: { in: claim.fieldIds } } });
  const live = await loadLiveFieldValues(ctx, seen, claimed.map((field) => field.fieldKey));

  await scoped.$transaction(async (tx) => {
    const locked = await tx.proposal.updateMany({ where: { id: proposalId, status: "PENDING" }, data: { status: "PENDING" } });
    const proposal = await tx.proposal.findFirst({ where: { id: proposalId } });
    if (locked.count === 0 || !proposal) return;
    const marks = readAutoApplyMarks(proposal.changes);
    // Another claim, another link or a step that took over since the read above: leave it, the next action or view settles it.
    if (marks.claim?.stepRunId !== claim.stepRunId || proposal.companyId !== seen.companyId || proposal.contactId !== seen.contactId) return;
    if (await isAutoClaimLive(tx, marks.claim)) return;

    const filled = claimed.filter((field) => field.fieldKey in live && sameLiveValue(field.incomingValue, live[field.fieldKey]));
    for (const field of claimed) {
      const data = field.fieldKey in live ? { currentValue: toJsonOrDbNull(live[field.fieldKey] ?? null) } : {};
      const undecided = filled.includes(field) ? {} : { decision: "PENDING" as const, decidedAt: null };
      await tx.proposalField.updateMany({ where: { id: field.id }, data: { ...data, ...undecided } });
    }
    const written = [...new Set([...marks.written, ...filled.map((field) => field.id)])];
    const changes = withAutoApplyMarks(proposal.changes, { written, claim: null });
    const fields = await tx.proposalField.findMany({ where: { proposalId }, select: { id: true, fieldKey: true } });
    const complete = fields.every((field) => written.includes(field.id));
    const appliedKeys = fields.map((field) => field.fieldKey);
    await tx.proposal.update({
      where: { id: proposalId },
      data: complete
        ? {
            status: "APPLIED",
            note: "An automation filled in every change.",
            changes: mergeApplyResult(changes as typeof proposal.changes, { outcome: "APPLIED", appliedFieldKeys: appliedKeys, failures: [] }),
          }
        : { changes },
    });
    // Recorded as the system under the step's automation name, not as the person whose view or action set this off.
    await writeAudit(tx, makeSystemCtx(ctx.workspaceId, await stoppedStepActorName(tx, claim.stepRunId), []), {
      action: complete ? "INTAKE_APPLIED" : "INTAKE_FIELD_DECIDED",
      resource: "intake",
      resourceId: proposalId,
      summary:
        "An automation stopped while filling in " + (proposal.title ?? "an intake item") + ": " + filled.length + " change(s) are on the record, " +
        (claimed.length - filled.length) + " are undecided again",
      proposalId,
      after: { filledKeys: filled.map((field) => field.fieldKey), automatic: true },
    });
  });
}
