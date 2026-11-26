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

// Brings an archived document back with the status it had before (a draft when that was not recorded).
export async function unarchiveGeneratedDocument(ctx: Ctx, input: unknown) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.status !== "ARCHIVED") throw new ConflictError("This document is not archived.");
  const { archivedFrom, ...rest } = (doc.metadata && typeof doc.metadata === "object" && !Array.isArray(doc.metadata) ? doc.metadata : {}) as Record<string, unknown>;
  const restored = archivedFrom === "FINALIZED" ? "FINALIZED" : "DRAFT";
  await getScopedDb(ctx).$transaction(async (tx) => {
    const result = await tx.generatedDocument.updateMany({
      where: { id: documentId, status: "ARCHIVED", deletedAt: null },
      data: { status: restored, metadata: rest as Prisma.InputJsonObject },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_UNARCHIVED",
      resource: "generation",
      resourceId: documentId,
      summary: "Unarchived " + doc.title,
      before: { status: "ARCHIVED" },
      after: { status: restored },
    });
  });
  return { documentId, status: restored };
}
