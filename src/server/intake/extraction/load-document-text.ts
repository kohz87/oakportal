import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The text the vault stored for the document's pages, in page order, uncut. Null when no page has text (scans and images).
// The caller masks ID numbers first and then cuts it, so a number cannot be split across the cut and escape the mask.
export async function loadDocumentText(ctx: Ctx, documentId: string): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  const processing = await scoped.processingDocument.findFirst({ where: { documentId }, select: { id: true } });
  if (!processing) return null;
  const pages = await scoped.documentPage.findMany({
    where: { processingDocumentId: processing.id },
    orderBy: { pageNumber: "asc" },
    select: { pageNumber: true, text: true },
  });
  const parts = pages.filter((page) => page.text).map((page) => "[Page " + page.pageNumber + "]\n" + page.text);
  if (parts.length === 0) return null;
  return parts.join("\n\n");
}
