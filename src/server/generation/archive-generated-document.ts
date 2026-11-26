import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { loadLiveDocument } from "./load-live-document";
import { documentRefSchema } from "./schemas";

// Moves a draft or finalised document out of the default list. It keeps its PDF, comments and envelopes, and the
// status it had is remembered in the metadata so unarchiving puts it back exactly.
export async function archiveGeneratedDocument(ctx: Ctx, input: unknown) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.status === "ARCHIVED") throw new ConflictError("This document is already archived.");
  const metadata = doc.metadata && typeof doc.metadata === "object" && !Array.isArray(doc.metadata) ? doc.metadata : {};
  await getScopedDb(ctx).$transaction(async (tx) => {
    const result = await tx.generatedDocument.updateMany({
      where: { id: documentId, status: doc.status, deletedAt: null },
      data: { status: "ARCHIVED", metadata: { ...metadata, archivedFrom: doc.status } as Prisma.InputJsonObject },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_ARCHIVED",
      resource: "generation",
      resourceId: documentId,
      summary: "Archived " + doc.title,
      before: { status: doc.status },
      after: { status: "ARCHIVED" },
    });
  });
  return { documentId };
}
