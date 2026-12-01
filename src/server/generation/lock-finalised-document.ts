import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import type { Prisma } from "@/generated/prisma/client";

export interface LockInput {
  documentId: string;
  userId: string;
  now: Date;
  title: string;
  metadata: Record<string, unknown>;
  vaultDocumentId: string;
}

// Marks a draft as finalised (only if it is still a draft) and writes the audit entry in the same transaction.
export async function lockFinalisedDocument(ctx: Ctx, input: LockInput): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    const result = await tx.generatedDocument.updateMany({
      where: { id: input.documentId, status: "DRAFT", deletedAt: null },
      data: {
        status: "FINALIZED",
        finalizedAt: input.now,
        finalizedById: input.userId,
        // unfinalizedAt is kept on purpose: it records the last unlock, so a signed copy made before it is known to be out of date.
        metadata: { ...input.metadata, vaultDocumentId: input.vaultDocumentId } as Prisma.InputJsonObject,
      },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_FINALISED",
      resource: "generation",
      resourceId: input.documentId,
      summary: "Finalised " + input.title + " and filed a copy in the vault",
      after: { vaultDocumentId: input.vaultDocumentId },
    });
  });
}
