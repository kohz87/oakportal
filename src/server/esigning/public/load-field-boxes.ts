import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { mapViewToPage } from "./map-view-to-page";
import { readSourceDocument } from "./read-source-document";
import type { SigningDocumentView } from "./load-signing-session";

// The size in PDF points of each placed field's box, keyed by field id, measured on the page as the signer sees it
// (rotation and CropBox applied). A document that cannot be read is logged by id and left out. Never throws.
export async function loadFieldBoxes(ctx: Ctx, documents: SigningDocumentView[]): Promise<Map<string, { width: number; height: number }>> {
  const boxes = new Map<string, { width: number; height: number }>();
  for (const view of documents) {
    if (view.fields.length === 0) continue;
    try {
      const row = await getScopedDb(ctx).esigningEnvelopeDocument.findFirst({ where: { id: view.id } });
      if (!row) throw new Error("document row not found");
      const pdf = await PDFDocument.load(await readSourceDocument(ctx, row));
      const pages = pdf.getPages();
      for (const field of view.fields) {
        const page = pages[field.pageNumber - 1];
        if (!page) throw new Error("field page not found");
        const mapper = mapViewToPage(page);
        boxes.set(field.id, { width: field.widthPercent * mapper.viewWidth, height: field.heightPercent * mapper.viewHeight });
      }
    } catch {
      logger.error("Could not read the field boxes of a signed document", { documentId: view.id });
    }
  }
  return boxes;
}
