import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ProposalFieldRow } from "@/server/forms/to-proposal-field-rows";
import { holdStepClaim, type StepClaim } from "../../run/hold-step-claim";
import { createFieldRowsInTx } from "./create-field-rows-in-tx";

// Adds field rows to a PENDING intake item (see createFieldRowsInTx). Fenced by the claim, in one transaction.
export async function writeProposalFields(
  ctx: Ctx,
  input: { proposalId: string; effectKey: string; claim: StepClaim; rows: readonly ProposalFieldRow[] },
): Promise<void> {
  assertAutomationCtx(ctx);
  if (input.rows.length === 0) return;
  await getScopedDb(ctx).$transaction(async (tx) => {
    await holdStepClaim(tx, input.claim);
    const proposal = await tx.proposal.findFirst({ where: { id: input.proposalId }, select: { status: true } });
    if (!proposal || proposal.status !== "PENDING") return;
    await createFieldRowsInTx(tx, { workspaceId: ctx.workspaceId, ...input });
  });
}
