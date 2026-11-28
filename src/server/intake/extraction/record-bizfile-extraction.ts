import type { Prisma } from "@/generated/prisma/client";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildBizfileFlags } from "./bizfile-flags";
import { buildBizfileFieldDrafts } from "./bizfile-field-drafts";
import type { BizfileExtraction } from "./bizfile-extraction-schema";
import { BIZFILE_PROMPT_VERSION } from "./bizfile-prompt";
import { AI_PROVIDER_LABEL } from "./extraction-constants";
import { loadCompanySnapshot } from "./load-company-snapshot";
import { toNullableJson } from "./to-nullable-json";

export interface RecordBizfileInput {
  documentId: string;
  documentName: string;
  companyId: string;
  extracted: BizfileExtraction;
  model: string;
}

// Saves a successful reading in one transaction: the extraction row, the document cache, and a company Proposal
// with one field per value that differs from the record. Nothing on the company changes here.
export async function recordBizfileExtraction(ctx: Ctx, input: RecordBizfileInput): Promise<{ proposalId: string }> {
  const { documentId, documentName, companyId, extracted, model } = input;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { uen, snapshot } = await loadCompanySnapshot(tx, companyId);
    const now = new Date();
    const json = toInputJsonObject(extracted);
    const extraction = await tx.documentExtraction.create({
      data: {
        workspaceId: ctx.workspaceId,
        documentId,
        provider: AI_PROVIDER_LABEL,
        model,
        status: "SUCCEEDED",
        extractedFields: json,
        completedAt: now,
      },
    });
    await tx.document.update({
      where: { id: documentId },
      data: { extractedAt: now, extractionStatus: "SUCCEEDED", extractionError: null, extractedData: json },
    });
    const drafts = buildBizfileFieldDrafts(extracted, snapshot);
    const otherCompany = extracted.uen
      ? await tx.company.findFirst({
          where: { uen: extracted.uen, id: { not: companyId }, deletedAt: null },
          select: { name: true },
        })
      : null;
    const flags = buildBizfileFlags({
      extractedUen: extracted.uen ?? null,
      companyUen: uen,
      otherCompanyName: otherCompany?.name ?? null,
    });
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: "BIZFILE",
        sourceKind: "BIZFILE",
        sourceName: "BizFile extraction",
        sourceRef: documentId,
        title: "BizFile: " + documentName,
        resource: "companies",
        companyId,
        changes: { flags, documentId, extractionId: extraction.id, promptVersion: BIZFILE_PROMPT_VERSION, model },
      },
    });
    if (drafts.length > 0) {
      await tx.proposalField.createMany({
        data: drafts.map((draft) => ({
          workspaceId: ctx.workspaceId,
          proposalId: proposal.id,
          fieldKey: draft.fieldKey,
          label: draft.label,
          currentValue: toNullableJson(draft.currentValue),
          incomingValue: draft.incomingValue as Prisma.InputJsonValue,
        })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "BIZFILE_EXTRACTED",
      resource: "intake",
      resourceId: proposal.id,
      summary: "Read BizFile " + documentName + ": " + drafts.length + " change(s) to review",
      proposalId: proposal.id,
      after: { documentId, changes: drafts.length },
    });
    return { proposalId: proposal.id };
  });
}
