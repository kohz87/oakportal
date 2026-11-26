import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { WriteResult } from "@/lib/proposals/write-result";
import { applyFinancialPatch } from "./apply-financial-patch";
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

// A person's correction of the reading: changed fields are merged, lines replaced when sent, totals checked again, and the
// status becomes IN_REVIEW. A reading with no row yet (a document typed by hand) is created here. Agents get a proposal.
export async function updateFinancialExtraction(ctx: Ctx, input: unknown): Promise<WriteResult<FinancialView>> {
  const patch = parseOrThrow(updateFinancialSchema, input);
  await requirePermission(ctx, "vault", "update");
  const scoped = getScopedDb(ctx);
  const document = await loadLiveDocument(scoped, patch.documentId);
  if (ctx.actor !== "person") {
    return createAgentFinancialProposal(ctx, {
      title: "Correct financial details: " + document.fileName,
      summary: "Drafted financial details for " + document.fileName,
      companyId: document.companyId,
      changes: { op: "financialUpdate", documentId: patch.documentId, patch: patch as unknown as Prisma.InputJsonObject },
    });
  }
  const existing = await loadFinancialExtraction(scoped, patch.documentId);
  if (existing?.reviewStatus === "APPROVED") {
    throw new ConflictError("This reading is approved and cannot be changed.");
  }
  const before = existing ? financialValuesFromRow(existing) : blankFinancialValues();
  const next = applyFinancialPatch(before, patch);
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
    const row = existing
      ? await tx.vaultFinancialExtraction.update({ where: { id: existing.id }, data })
      : await tx.vaultFinancialExtraction.create({ data: { ...data, workspaceId: ctx.workspaceId, documentId: patch.documentId } });
    await tx.vaultExtractionLine.deleteMany({ where: { extractionId: row.id } });
    if (next.lines.length > 0) {
      await tx.vaultExtractionLine.createMany({
        data: next.lines.map((line) => ({
          workspaceId: ctx.workspaceId,
          extractionId: row.id,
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
      resourceId: row.id,
      summary: "Changed the financial details of " + document.fileName + " (" + flags.length + " totals finding(s))",
      before: existing ? financialSnapshot(before) : undefined,
      after: financialSnapshot(next),
    });
  });
  const view = await loadFinancialView(scoped, patch.documentId);
  if (!view) throw new ConflictError("The reading could not be saved. Try again.");
  return { kind: "done", value: view };
}
