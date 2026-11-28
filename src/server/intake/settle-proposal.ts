import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { mergeApplyResult } from "./merge-apply-result";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Settles a claimed item as APPLIED or PARTIAL and writes the INTAKE_APPLIED audit row, inside the caller's transaction.
export async function settleProposal(
  tx: ScopedTx,
  ctx: Ctx,
  proposal: { id: string; sourceName: string; changes: Prisma.JsonValue },
  run: { outcome: "APPLIED" | "PARTIAL"; acceptedCount: number; appliedKeys: string[]; failures: string[] },
): Promise<void> {
  const { outcome, acceptedCount, appliedKeys, failures } = run;
  const note = "Applied " + appliedKeys.length + " of " + acceptedCount + " accepted change(s)." + (failures.length ? " " + failures.join(" ") : "");
  await tx.proposal.update({
    where: { id: proposal.id },
    data: { status: outcome, note, changes: mergeApplyResult(proposal.changes, { outcome, appliedFieldKeys: appliedKeys, failures }) },
  });
  await writeAudit(tx, ctx, {
    action: "INTAKE_APPLIED",
    resource: "intake",
    resourceId: proposal.id,
    summary:
      "Drafted by " + proposal.sourceName + ", applied by " + (ctx.actorName ?? "a person") + ": " + appliedKeys.length + " of " + acceptedCount + " change(s)",
    after: { outcome, appliedFieldKeys: appliedKeys },
    proposalId: proposal.id,
  });
}
