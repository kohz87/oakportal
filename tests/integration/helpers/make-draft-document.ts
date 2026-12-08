import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { storeFile } from "@/lib/storage/store-file";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";

// A draft generated document with a stored PDF, ready to finalise. Made-up content only.
export async function makeDraftDocument(
  ctx: Ctx,
  input: { companyId: string | null; title: string; pdf: Uint8Array; route?: string | null },
) {
  const file = await storeFile(ctx, { name: input.title + ".pdf", mimeType: "application/pdf", bytes: input.pdf });
  return db.generatedDocument.create({
    data: {
      workspaceId: ctx.workspaceId,
      title: input.title,
      content: wrapDocumentHtml("<p>Kopi Lane Holdings approves the accounts.</p>"),
      status: "DRAFT",
      companyId: input.companyId,
      pdfFileId: file.id,
      sharePointRelativeFolderPathSnapshot: input.route ?? null,
      createdById: ctx.userId!,
    },
  });
}
