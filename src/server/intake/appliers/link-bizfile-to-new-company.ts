import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { logger } from "@/lib/log/logger";
import { asRecord } from "../as-record";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import type { ProposalForApply } from "./intake-applier";

// After a new company is created from a BizFile: the proposal and the vault document are pointed at it. Best effort. The company
// already exists, so nothing here may throw: a throw would make the approval retry into the UEN clash. Only ids and messages are logged.
export async function linkBizfileToNewCompany(ctx: Ctx, proposal: ProposalForApply, companyId: string): Promise<void> {
  if (proposal.source !== "BIZFILE") return;
  const documentId = asRecord(proposal.changes)?.documentId;
  if (typeof documentId !== "string") return;
  const steps: [string, () => Promise<unknown>][] = [
    [
      "proposal",
      () =>
        getScopedDb(ctx).$transaction(async (tx) => {
          await tx.proposal.update({ where: { id: proposal.id }, data: { companyId } });
          await writeAudit(tx, ctx, {
            action: "PROPOSAL_COMPANY_LINKED",
            resource: "companies",
            resourceId: companyId,
            summary: "Filed an approved BizFile proposal under the new company",
            proposalId: proposal.id,
            after: { proposalId: proposal.id, companyId, documentId },
          });
        }),
    ],
    ["document", () => updateVaultDocument(ctx, { documentId, companyId })],
  ];
  for (const [step, run] of steps) {
    try {
      await run();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      const expected = err instanceof PermissionError || err instanceof NotFoundError || err instanceof ConflictError;
      const fields = { step, proposalId: proposal.id, companyId, documentId, reason: message };
      if (expected) logger.warn("BizFile not filed under the new company", fields);
      else logger.error("BizFile not filed under the new company", fields);
    }
  }
}
