import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { WriteResult } from "@/lib/proposals/write-result";
import { applyFinancialPatch } from "./apply-financial-patch";
import { keepStoredWhenMasked } from "./keep-stored-when-masked";
import { blankFinancialValues } from "./blank-financial-values";
import { checkFinancialTotals } from "./check-financial-totals";
import type { FinancialView } from "./financial-types";
import { financialHeaderData } from "./financial-header-data";
import { financialSnapshot } from "./financial-snapshot";
import { financialValuesFromRow } from "./financial-values-from-row";
import { updateFinancialSchema } from "./financial-input-schemas";
import { flagsToJson } from "./flags-to-json";
import { createAgentFinancialProposal } from "./create-agent-financial-proposal";
import { loadFinancialExtraction } from "./load-financial-extraction";
import { loadFinancialView } from "./load-financial-view";
import { loadLiveDocument } from "./load-live-document";
import { staleReadingError } from "./stale-reading-error";

// A person's correction of the reading (never created for a BizFile): changed fields are merged, lines replaced when sent, totals checked again, and the
// status becomes IN_REVIEW. A reading with no row yet (a document typed by hand) is created here. A person sends the
// updatedAt of the reading they loaded (null for none); the write is refused if it changed since. Agents get a proposal
// that pins the reading as it was when they drafted.
export async function updateFinancialExtraction(ctx: Ctx, input: unknown): Promise<WriteResult<FinancialView>> {
  const patch = parseOrThrow(updateFinancialSchema, input);
  await requirePermission(ctx, "vault", "update");
  const scoped = getScopedDb(ctx);
  const document = await loadLiveDocument(scoped, patch.documentId);
  const existing = await loadFinancialExtraction(scoped, patch.documentId);
  if (ctx.actor !== "person") {
    return createAgentFinancialProposal(ctx, {
      title: "Correct financial details: " + document.fileName,
      summary: "Drafted financial details for " + document.fileName,
      companyId: document.companyId,
      changes: { op: "financialUpdate", documentId: patch.documentId, patch: { ...patch, expectedUpdatedAt: existing ? existing.updatedAt.toISOString() : null } as unknown as Prisma.InputJsonObject },
    });
  }
  if (!existing && document.subCategory === "BIZFILE") {
    throw new ValidationError("A BizFile has no financial reading. Its details are read in the intake inbox.");
  }
  if (existing?.reviewStatus === "APPROVED") {
    throw new ConflictError("This reading is approved and cannot be changed.");
  }
  if (patch.expectedUpdatedAt === undefined) {
    throw new ValidationError("Reload the page before saving, so your changes are checked against the current reading.");
  }
  if ((existing ? existing.updatedAt.toISOString() : null) !== patch.expectedUpdatedAt) throw staleReadingError();
  const before = existing ? financialValuesFromRow(existing) : blankFinancialValues();
  const next = applyFinancialPatch(before, keepStoredWhenMasked(before, patch));
  const flags = checkFinancialTotals({
    lines: next.lines,
    subtotalCents: next.subtotalCents,
    taxCents: next.taxCents,
    totalCents: next.totalCents,
  });
  await scoped.$transaction(async (tx) => {
    const data = {
      ...financialHeaderData(next),
      flags: flagsToJson(flags),
      reviewStatus: "IN_REVIEW" as const,
    };
    let rowId: string;
    if (existing) {
      const changed = await tx.vaultFinancialExtraction.updateMany({
        where: { id: existing.id, updatedAt: existing.updatedAt, reviewStatus: { not: "APPROVED" } },
        data,
      });
      if (changed.count === 0) throw staleReadingError();
      rowId = existing.id;
    } else {
      try {
        rowId = (await tx.vaultFinancialExtraction.create({ data: { ...data, workspaceId: ctx.workspaceId, documentId: patch.documentId } })).id;
      } catch (err) {
        // Someone created the reading between the check and the insert (one reading per document).
        if ((err as { code?: string }).code === "P2002") throw staleReadingError();
        throw err;
      }
    }
    await tx.vaultExtractionLine.deleteMany({ where: { extractionId: rowId } });
    if (next.lines.length > 0) {
      await tx.vaultExtractionLine.createMany({
        data: next.lines.map((line) => ({
          workspaceId: ctx.workspaceId,
          extractionId: rowId,
          position: line.position,
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          amountCents: line.amountCents,
        })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "FINANCIAL_UPDATED",
      resource: "vault",
      resourceId: rowId,
      summary: "Changed the financial details of " + document.fileName + " (" + flags.length + " totals finding(s))",
      before: existing ? financialSnapshot(before) : undefined,
      after: financialSnapshot(next),
    });
  });
  const view = await loadFinancialView(scoped, patch.documentId);
  if (!view) throw new ConflictError("The reading could not be saved. Try again.");
  return { kind: "done", value: view };
}
