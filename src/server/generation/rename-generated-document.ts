import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { loadLiveDocument } from "./load-live-document";
import { renameDocumentSchema } from "./schemas";

// Changes the name of a generated document. The PDF, the vault copy and any envelope already made keep the old name.
export async function renameGeneratedDocument(ctx: Ctx, input: unknown) {
  const { documentId, title } = parseOrThrow(renameDocumentSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.title === title) return { documentId, title };
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.generatedDocument.updateMany({ where: { id: documentId, deletedAt: null }, data: { title } });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_RENAMED",
      resource: "generation",
      resourceId: documentId,
      summary: "Renamed " + doc.title + " to " + title,
      before: { title: doc.title },
      after: { title },
    });
  });
  return { documentId, title };
}
