import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { unlinkDocumentSchema } from "./schemas";

// Removes a link that touches this document. A link from another document is not reachable from here.
export async function unlinkVaultDocument(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(unlinkDocumentSchema, input);
  await requirePermission(ctx, "vault", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    const link = await tx.documentLink.findFirst({
      where: {
        id: valid.linkId,
        OR: [{ sourceDocumentId: processing.id }, { targetDocumentId: processing.id }],
      },
      select: { id: true },
    });
    if (!link) throw new NotFoundError("Link not found.");
    await tx.documentLink.deleteMany({ where: { id: link.id } });
    await recordVaultEvent(tx, ctx, { processingDocumentId: processing.id, companyId: document.companyId, eventType: "UNLINKED" });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_UNLINKED",
      resource: "vault",
      resourceId: document.id,
      summary: "Removed a link from " + document.fileName,
    });
  });
}
