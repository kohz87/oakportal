import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFString } from "pdf-lib";
import type { LinkedSignMarks } from "./link-sign-marks";
import type { SignAnchor } from "./sign-anchor-schema";


// Reads the box of each marked line from the links Chrome wrote (link-sign-marks.ts), and returns the PDF without them. Without marks the PDF
// comes back untouched. A mark Chrome wrote no link for has no anchor, and its signature box is then placed as it was before anchors.
export async function readSignAnchors(pdf: Uint8Array, marks: LinkedSignMarks["marks"]): Promise<{ bytes: Uint8Array; anchors: SignAnchor[] }> {
  if (marks.length === 0) return { bytes: pdf, anchors: [] };
  const share = (value: number) => Math.min(1, Math.max(0, value));
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  const byUrl = new Map(marks.map(({ url, mark }) => [url, mark]));
  const anchors = new Map<string, SignAnchor>();
  doc.getPages().forEach((page, index) => {
    const annots = page.node.Annots();
    if (!annots) return;
    const box = page.getMediaBox();
    for (let i = annots.size() - 1; i >= 0; i -= 1) {
      const link = annots.lookupMaybe(i, PDFDict);
      const action = link?.lookupMaybe(PDFName.of("A"), PDFDict);
      const uri = action?.lookupMaybe(PDFName.of("URI"), PDFString, PDFHexString)?.decodeText();
      const mark = uri === undefined ? undefined : byUrl.get(uri);
      const rect = link?.lookupMaybe(PDFName.of("Rect"), PDFArray)?.asRectangle();
      if (!mark || !rect) continue;
      const ref = annots.get(i);
      annots.remove(i);
      doc.context.delete(ref as Parameters<typeof doc.context.delete>[0]);
      const [left, top] = [(rect.x - box.x) / box.width, 1 - (rect.y + rect.height - box.y) / box.height];
      anchors.set(mark.key, { ...mark, page: index + 1, x: share(left), y: share(top), width: share(rect.width / box.width), height: share(rect.height / box.height) });
    }
    if (annots.size() === 0) page.node.delete(PDFName.of("Annots"));
  });
  // In the order of the text, whatever order the links were written in.
  return { bytes: await doc.save(), anchors: marks.flatMap(({ mark }) => anchors.get(mark.key) ?? []) };
}
