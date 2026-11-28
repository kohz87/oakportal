import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import type { FinancialValues } from "./build-financial-values";
import { checkFinancialTotals } from "./check-financial-totals";
import { financialHeaderData } from "./financial-header-data";
import { financialSnapshot } from "./financial-snapshot";
import { financialValuesFromRow } from "./financial-values-from-row";
import { leaveFiledNotRead } from "../leave-filed-not-read";
import { flagsToJson } from "./flags-to-json";

export interface RecordFinancialReadingInput {
  documentId: string;
  values: FinancialValues;
  provider: string;
  model: string;
}

// Saves a machine reading in one transaction: the header, the totals findings, the lines (replaced) and an audit row.
// An approved reading is never replaced. The status starts at EXTRACTED.
export async function recordFinancialReading(ctx: Ctx, input: RecordFinancialReadingInput): Promise<string> {
  const { documentId, values, provider, model } = input;
  const flags = checkFinancialTotals({
    lines: values.lines,
    subtotalCents: values.subtotalCents,
    taxCents: values.taxCents,
    totalCents: values.totalCents,
  });
  return getScopedDb(ctx).$transaction(async (tx) => {
    const existing = await tx.vaultFinancialExtraction.findFirst({ where: { documentId } });
    if (existing?.reviewStatus === "APPROVED") {
      throw new ConflictError("This reading is approved and cannot be replaced.");
    }
    // A new read replaces what was there (a person's corrections included), so the audit row keeps it as "before".
    const before = existing
      ? financialSnapshot(
          financialValuesFromRow({ ...existing, lines: await tx.vaultExtractionLine.findMany({ where: { extractionId: existing.id }, orderBy: { position: "asc" } }) }),
        )
      : undefined;
    const header = {
      ...financialHeaderData(values),
      flags: flagsToJson(flags),
      reviewStatus: "EXTRACTED" as const,
      provider,
      model,
      extractedAt: new Date(),
      approvedById: null,
      approvedByName: null,
      approvedAt: null,
    };
    const row = existing
      ? await tx.vaultFinancialExtraction.update({ where: { id: existing.id }, data: header })
      : await tx.vaultFinancialExtraction.create({ data: { ...header, workspaceId: ctx.workspaceId, documentId } });
    await tx.vaultExtractionLine.deleteMany({ where: { extractionId: row.id } });
    if (values.lines.length > 0) {
      await tx.vaultExtractionLine.createMany({
        data: values.lines.map((line) => ({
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
    await leaveFiledNotRead(tx, ctx, documentId);
    await writeAudit(tx, ctx, {
      action: "FINANCIAL_EXTRACTED",
      resource: "vault",
      resourceId: row.id,
      summary: "Read " + values.kind.toLowerCase() + " details: " + values.lines.length + " line(s), " + flags.length + " totals finding(s)",
      before: before ? { reviewStatus: existing?.reviewStatus, ...before } : undefined,
      after: { documentId, model, provider, flags: flags.length },
    });
    return row.id;
  });
}
