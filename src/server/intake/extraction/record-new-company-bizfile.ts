import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { findCompanyClash } from "@/server/companies/find-company-clash";
import { buildCompanyProposalFields } from "@/server/companies/build-company-proposal-fields";
import type { BizfileExtraction } from "./bizfile-extraction-schema";
import { BIZFILE_PROMPT_VERSION } from "./bizfile-prompt";
import { bizfileToNewCompanyValues } from "./bizfile-to-new-company-values";
import { findPendingNewCompanyProposal } from "./find-pending-new-company-proposal";
import { recordFailedExtraction } from "./record-failed-extraction";
import { saveBizfileReading } from "./save-bizfile-reading";

export type NewCompanyReading =
  | { status: "SUCCEEDED"; proposalId: string }
  | { status: "EXISTS"; companyId: string; companyName: string }
  | { status: "WAITING"; proposalId: string }
  | { status: "FAILED"; message: string };

const NO_NAME_OR_UEN = "The BizFile does not show a company name and UEN, so a new company cannot be proposed.";
const NO_ENTITY_TYPE = "The BizFile does not give the entity type. Private limited is filled in; check it and change it before creating the company if that is wrong.";
const NOT_ON_BIZFILE = { entityType: "Entity type (not on the BizFile; check it)", status: "Status (not on the BizFile; check it)" } as const;

// Reads a BizFile for a company that does not exist yet. Nothing is created here: the result is a proposal for the intake
// inbox, or a reason why none is made. Permission (companies:create) is checked by extractDocument before this runs.
export async function recordNewCompanyBizfile(
  ctx: Ctx,
  input: { documentId: string; documentName: string; extracted: BizfileExtraction; model: string },
): Promise<NewCompanyReading> {
  const { documentId, documentName, extracted, model } = input;
  const name = extracted.name;
  const uen = extracted.uen;
  if (!name || !uen) {
    await recordFailedExtraction(ctx, documentId, NO_NAME_OR_UEN, model);
    return { status: "FAILED", message: NO_NAME_OR_UEN };
  }
  const scoped = getScopedDb(ctx);

  // A refusal keeps the reading (extraction row and document cache) and writes one audit entry; a proposal is written below.
  let refusal: { summary: string; result: NewCompanyReading } | null = null;
  const existing = await scoped.company.findFirst({ where: { uen, deletedAt: null }, select: { id: true, name: true } });
  if (existing) {
    refusal = {
      summary: "Read BizFile " + documentName + ": a company with this UEN already exists (" + existing.name + "). No new company proposed.",
      result: { status: "EXISTS", companyId: existing.id, companyName: existing.name },
    };
  } else {
    const clash = await findCompanyClash(ctx, { uen, name });
    if (clash) {
      refusal = { summary: "Read BizFile " + documentName + ": not proposed: " + clash, result: { status: "FAILED", message: clash } };
    } else {
      const waiting = await findPendingNewCompanyProposal(ctx, uen);
      if (waiting) {
        refusal = {
          summary: "Read BizFile " + documentName + ": a new company with this UEN is already waiting for review. No second proposal.",
          result: { status: "WAITING", proposalId: waiting },
        };
      }
    }
  }
  if (refusal) {
    const kept = refusal;
    await scoped.$transaction(async (tx) => {
      await saveBizfileReading(tx, ctx, { documentId, extracted, model });
      await writeAudit(tx, ctx, {
        action: "BIZFILE_EXTRACTED",
        resource: "vault",
        resourceId: documentId,
        summary: kept.summary,
        after: { documentId },
      });
    });
    return kept.result;
  }

  const flags = extracted.entityType ? [] : [NO_ENTITY_TYPE];
  // The entity type and status are always shown, so a person can set them before creating the company. When the BizFile
  // does not give one, the default the company would get is filled in and the row says it is a guess.
  const values = bizfileToNewCompanyValues(extracted);
  const fields = buildCompanyProposalFields({ entityType: "PRIVATE_LIMITED", status: "LIVE", ...values }, [], null).map((field) => {
    const key = field.fieldKey.slice("newCompany.".length);
    return (key === "entityType" || key === "status") && !values[key] ? { ...field, label: NOT_ON_BIZFILE[key] } : field;
  });
  const proposalId = await scoped.$transaction(async (tx) => {
    const { extractionId } = await saveBizfileReading(tx, ctx, { documentId, extracted, model });
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: "BIZFILE",
        sourceKind: "BIZFILE",
        sourceName: "BizFile extraction",
        sourceRef: documentId,
        title: ("New company from BizFile: " + name + " (" + uen + ")").slice(0, 300),
        resource: "companies",
        companyId: null,
        changes: {
          op: "createCompany",
          uen,
          dedupeKey: "newCompany:" + uen,
          documentId,
          extractionId,
          promptVersion: BIZFILE_PROMPT_VERSION,
          model,
          flags,
        },
      },
    });
    if (fields.length > 0) {
      await tx.proposalField.createMany({
        data: fields.map((field) => ({
          workspaceId: ctx.workspaceId,
          proposalId: proposal.id,
          fieldKey: field.fieldKey,
          label: field.label,
          incomingValue: field.incomingValue as Prisma.InputJsonValue,
        })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "BIZFILE_EXTRACTED",
      resource: "intake",
      resourceId: proposal.id,
      summary: "Read BizFile " + documentName + ": new company " + name + " proposed for review",
      proposalId: proposal.id,
      after: { documentId, changes: fields.length },
    });
    return proposal.id;
  });
  return { status: "SUCCEEDED", proposalId };
}
