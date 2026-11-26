import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { sanitizePdfText } from "./sanitize-pdf-text";

interface PlacementBox {
  pageNumber: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
}

export type StampPlacement =
  | (PlacementBox & { kind: "text"; text: string })
  | (PlacementBox & { kind: "image"; png: Uint8Array });

// Writes every signed value onto the original PDF. Field fractions are measured from the top-left, so y is flipped.
export async function stampSignedPdf(original: Uint8Array, placements: StampPlacement[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(original);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  for (const p of placements) {
    const page = pages[p.pageNumber - 1];
    if (!page) throw new Error("A field sits on a page that does not exist.");
    const { width, height } = page.getSize();
    const boxW = p.widthPercent * width;
    const boxH = p.heightPercent * height;
    const x = p.xPercent * width;
    const y = height - p.yPercent * height - boxH;
    if (p.kind === "image") {
      const img = await pdf.embedPng(p.png);
      const scale = Math.min(boxW / img.width, boxH / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      page.drawImage(img, { x: x + (boxW - w) / 2, y: y + (boxH - h) / 2, width: w, height: h });
      continue;
    }
    const text = sanitizePdfText(p.text);
    let size = Math.min(12, boxH * 0.6);
    while (size > 6 && font.widthOfTextAtSize(text, size) > boxW - 4) size -= 0.5;
    page.drawText(text, { x: x + 2, y: y + (boxH - size) / 2 + size * 0.2, size, font, color: rgb(0.05, 0.05, 0.2) });
  }
  return pdf.save();
}
