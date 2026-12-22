import { writeAudit } from "@/lib/audit/write-audit";
import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/server/forms/to-input-json";
import type { ProposalFieldRow } from "@/server/forms/to-proposal-field-rows";
import { LINK_MARKERS } from "@/server/intake/read-link-marker";
import { holdStepClaim, type StepClaim } from "../../run/hold-step-claim";
import { idForEffect } from "../../run/id-for-effect";
import { createFieldRowsInTx } from "./create-field-rows-in-tx";

export interface AutomationProposalInput {
  automationName: string;
  effectKey: string;
  claim: StepClaim;
  // The response or signing the item is about.
  subjectId: string;
  // The record the item is about, as intake shows it: "forms", "contacts" or "companies".
  resource: "forms" | "contacts" | "companies";
  title: string;
  companyId: string | null;
  contactId: string | null;
  // The field rows written with the item, so it never exists without them.
  rows?: readonly ProposalFieldRow[];
}

// Makes the intake item of one step, with the id the step's effect key gives. A repeat (a retry) finds the item made before and makes no
// second one. The item and its rows are one transaction. Returns its id.
export async function createAutomationProposal(ctx: Ctx, input: AutomationProposalInput): Promise<string> {
  assertAutomationCtx(ctx);
  const proposalId = idForEffect(input.effectKey, "proposal");
  await getScopedDb(ctx).$transaction(async (tx) => {
    await holdStepClaim(tx, input.claim);
    const existing = await tx.proposal.findFirst({ where: { id: proposalId }, select: { id: true } });
    if (existing) return;
    await tx.proposal.create({
      data: {
        id: proposalId,
        workspaceId: ctx.workspaceId,
        source: "AUTOMATION",
        sourceKind: "AUTOMATION",
        sourceName: input.automationName,
        resource: input.resource,
        // A link the item is made with is this step's own.
        changes: toInputJson({
          ...(input.companyId ? { [LINK_MARKERS.company]: input.effectKey } : {}),
          ...(input.contactId ? { [LINK_MARKERS.contact]: input.effectKey } : {}),
        }),
        title: input.title,
        sourceRef: input.subjectId,
        companyId: input.companyId,
        contactId: input.contactId,
      },
    });
    await createFieldRowsInTx(tx, { workspaceId: ctx.workspaceId, proposalId, effectKey: input.effectKey, rows: input.rows ?? [] });
    await writeAudit(tx, ctx, {
      action: "PROPOSAL_CREATED",
      resource: "intake",
      resourceId: proposalId,
      summary: "Proposed " + input.title + " from automation " + input.automationName,
      proposalId,
    });
  });
  return proposalId;
}
