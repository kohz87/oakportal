import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { EXTRACTION_TEXT_LIMIT } from "./extraction-constants";

// The text the vault stored for the document's pages, in page order. Null when no page has text (scans and images).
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
  return parts.join("\n\n").slice(0, EXTRACTION_TEXT_LIMIT);
}
