import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { WriteResult } from "@/lib/proposals/write-result";
import type { FinancialView } from "./financial-types";
import { approveFinancialSchema } from "./financial-input-schemas";
import { createAgentFinancialProposal } from "./create-agent-financial-proposal";
import { financialSnapshot } from "./financial-snapshot";
import { financialValuesFromRow } from "./financial-values-from-row";
import { loadFinancialExtraction } from "./load-financial-extraction";
import { loadFinancialView } from "./load-financial-view";
import { loadLiveDocument } from "./load-live-document";
import { staleReadingError } from "./stale-reading-error";
import { toFinancialView } from "./to-financial-view";

// Approves a reading. A person with vault approval does it, and sends the updatedAt of the reading they were looking at;
// if the reading changed since, nothing is approved. The total must be there, and any totals finding must be acknowledged
// on purpose. The audit row keeps the full approved values. An agent's approval becomes a proposal that pins the reading
// it saw and carries a copy of it for the approver to read; the agent's acknowledgement is never carried over.
export async function approveFinancialExtraction(ctx: Ctx, input: unknown): Promise<WriteResult<FinancialView>> {
  const valid = parseOrThrow(approveFinancialSchema, input);
  const scoped = getScopedDb(ctx);
  await requirePermission(ctx, "vault", ctx.actor === "person" ? "approve" : "update");
  const document = await loadLiveDocument(scoped, valid.documentId);
  const existing = await loadFinancialExtraction(scoped, valid.documentId);
  if (!existing) throw new ValidationError("There is no reading to approve yet. Enter the details first.");
  if (existing.reviewStatus === "APPROVED") throw new ConflictError("This reading is already approved.");
  const view = toFinancialView(existing);
  const snapshot = financialSnapshot(financialValuesFromRow(existing));
  if (ctx.actor !== "person") {
    return createAgentFinancialProposal(ctx, {
      title: "Approve financial details: " + document.fileName,
      summary: "Proposed approval of the financial details of " + document.fileName,
      companyId: document.companyId,
      changes: {
        op: "financialApprove",
        documentId: valid.documentId,
        expectedUpdatedAt: view.updatedAt,
        snapshot: { ...snapshot, flags: view.flags as unknown as Prisma.InputJsonValue },
      },
    });
  }
  if (valid.expectedUpdatedAt === undefined) {
    throw new ValidationError("Reload the page before approving, so the approval covers the values you see.");
  }
  if (valid.expectedUpdatedAt !== view.updatedAt) throw staleReadingError();
  if (view.totalCents === null) {
    throw new ValidationError("Enter the total before approving.", { total: ["Enter the total."] });
  }
  if (view.flags.length > 0 && !valid.acknowledgeFlags) {
    throw new ValidationError("The totals do not add up. Correct them, or approve with the differences acknowledged.", {
      flags: ["The totals do not add up."],
    });
  }
  const now = new Date();
  await scoped.$transaction(async (tx) => {
    const changed = await tx.vaultFinancialExtraction.updateMany({
      where: { id: existing.id, updatedAt: existing.updatedAt, reviewStatus: { not: "APPROVED" } },
      data: {
        reviewStatus: "APPROVED",
        approvedAt: now,
        approvedById: ctx.userId,
        approvedByName: ctx.actorName ?? null,
      },
    });
    if (changed.count === 0) throw staleReadingError();
    await writeAudit(tx, ctx, {
      action: "FINANCIAL_APPROVED",
      resource: "vault",
      resourceId: existing.id,
      summary: "Approved the financial details of " + document.fileName + (view.flags.length > 0 ? " with " + view.flags.length + " totals finding(s) acknowledged" : ""),
      after: {
        documentId: valid.documentId,
        totalCents: view.totalCents,
        flags: view.flags.length,
        financialSnapshot: snapshot,
        findings: view.flags as unknown as Prisma.InputJsonValue,
      },
    });
  });
  const approved = await loadFinancialView(scoped, valid.documentId);
  if (!approved) throw new ConflictError("The reading could not be approved. Try again.");
  return { kind: "done", value: approved };
}
