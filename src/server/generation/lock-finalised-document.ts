import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { refreshDraftEnvelopes } from "@/server/esigning/anchors/refresh-draft-envelopes";
import { automationEventKey } from "@/server/automations/events/automation-event-key";
import { emitAutomationEvent } from "@/server/automations/events/emit-automation-event";
import type { Prisma } from "@/generated/prisma/client";
import { keepDocumentVersion } from "./versions/keep-document-version";
import { lockGeneratedDocument } from "./versions/lock-generated-document";

export interface LockInput {
  documentId: string;
  /** The revision that was read and rendered; the lock only takes while the document is still at it, under the same name. */
  revision: number;
  userId: string;
  now: Date;
  title: string;
  metadata: Record<string, unknown>;
  vaultDocumentId: string;
  /** The PDF that is finalised. */
  pdf: Uint8Array;
  /** What is open in it that this person was shown and meant so. */
  open?: readonly string[];
  /** The SharePoint filing to queue for this revision (planned by the caller), if any. */
  filing?: Prisma.EsigningSharePointFilingCreateManyInput | null;
}

// Marks a draft as finalised (only if it is still a draft) and, in the same transaction, keeps the version that was finalised, brings the envelopes
// not sent yet that hold it up to date, queues its SharePoint filing and writes the audit entry.
export async function lockFinalisedDocument(ctx: Ctx, input: LockInput): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    await lockGeneratedDocument(tx, ctx.workspaceId, input.documentId);
    const result = await tx.generatedDocument.updateMany({
      where: { id: input.documentId, status: "DRAFT", revision: input.revision, title: input.title, deletedAt: null },
      data: {
        status: "FINALIZED",
        finalizedAt: input.now,
        finalizedById: input.userId,
        // unfinalizedAt is kept on purpose: it records the last unlock, so a signed copy made before it is known to be out of date.
        metadata: { ...input.metadata, vaultDocumentId: input.vaultDocumentId } as Prisma.InputJsonObject,
      },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    await keepDocumentVersion(tx, ctx, { documentId: input.documentId, reason: "finalised" });
    await refreshDraftEnvelopes(tx, ctx, { generatedDocumentId: input.documentId, pdf: input.pdf });
    // Inside the lock, so an unlock can never land between the two, and a crash cannot lose the filing. A second one for the same revision queues
    // nothing (unique on document and revision).
    const queued = input.filing ? (await tx.esigningSharePointFiling.createMany({ data: [input.filing], skipDuplicates: true })).count : 0;
    await emitAutomationEvent(tx, ctx, {
      trigger: "DOCUMENT_FINALISED",
      eventKey: automationEventKey({ trigger: "DOCUMENT_FINALISED", subjectId: input.documentId, revision: input.revision }),
      subjectId: input.documentId,
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_FINALISED",
      resource: "generation",
      resourceId: input.documentId,
      summary: "Finalised " + input.title + " and filed a copy in the vault" + (queued > 0 ? ", and queued it for SharePoint" : "") + (input.open?.length ? ". Not complete, and confirmed so: " + input.open.join(" ") : ""),
      after: { vaultDocumentId: input.vaultDocumentId, ...(input.open?.length ? { finalisedAlthough: [...input.open] } : {}), ...(queued > 0 ? { sharePointFilingQueued: true } : {}) },
    });
  });
}
