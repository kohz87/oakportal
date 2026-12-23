import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFString } from "pdf-lib";
import type { LinkedSignMarks } from "./link-sign-marks";
import type { SignAnchor } from "./sign-anchor-schema";

// How high a line of text is, near enough, in points.
const LINE = 12;

// Reads the box of each marked line from the links Chrome wrote (link-sign-marks.ts), and returns the PDF without them. Without marks the PDF
// comes back untouched. A mark Chrome wrote no link for has no anchor, and its signature box is then placed as it was before anchors.
// The room beside a line can run past the end of a page, and its box is then in two parts. The one on the page of the line counts.
export async function readSignAnchors(pdf: Uint8Array, marks: LinkedSignMarks["marks"]): Promise<{ bytes: Uint8Array; anchors: SignAnchor[] }> {
  if (marks.length === 0) return { bytes: pdf, anchors: [] };
  const share = (value: number) => Math.min(1, Math.max(0, value));
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  const byUrl = new Map(marks.map((one) => [one.url, one]));
  const anchors = new Map<string, SignAnchor>();
  doc.getPages().forEach((page, index) => {
    const annots = page.node.Annots();
    if (!annots) return;
    const box = page.getMediaBox();
    for (let i = annots.size() - 1; i >= 0; i -= 1) {
      const link = annots.lookupMaybe(i, PDFDict);
      const action = link?.lookupMaybe(PDFName.of("A"), PDFDict);
      const uri = action?.lookupMaybe(PDFName.of("URI"), PDFString, PDFHexString)?.decodeText();
      const { mark, room } = (uri === undefined ? undefined : byUrl.get(uri)) ?? {};
      const rect = link?.lookupMaybe(PDFName.of("Rect"), PDFArray)?.asRectangle();
      if (!mark || !rect) continue;
      const ref = annots.get(i);
      annots.remove(i);
      doc.context.delete(ref as Parameters<typeof doc.context.delete>[0]);
      const first = anchors.get(mark.key);
      if (first && room) {
        // As shares, because a page that is too wide prints smaller. The line stands in the first part when that is higher than the room above the line.
        const [upper, lower] = [first.height * box.height, rect.height];
        if (upper / (upper + lower) > (room.above + LINE / 2) / (room.above + LINE + room.below)) continue;
      }
      const [left, top] = [(rect.x - box.x) / box.width, 1 - (rect.y + rect.height - box.y) / box.height];
      anchors.set(mark.key, { ...mark, page: index + 1, x: share(left), y: share(top), width: share(rect.width / box.width), height: share(rect.height / box.height) });
    }
    if (annots.size() === 0) page.node.delete(PDFName.of("Annots"));
  });
  // In the order of the text, whatever order the links were written in.
  return { bytes: await doc.save(), anchors: marks.flatMap(({ mark }) => anchors.get(mark.key) ?? []) };
}
