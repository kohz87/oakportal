import fc from "fast-check";
import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeRealPng } from "../../../../tests/integration/helpers/make-real-png";
import { mapViewToPage } from "./map-view-to-page";
import { stampSignedPdf } from "./stamp-signed-pdf";

const ID = "SIG-7F3K-29QD";

type Box = { xPercent: number; yPercent: number; widthPercent: number; heightPercent: number };

// Where the pieces of text with these words are on the page, in the viewer's points.
async function places(bytes: Uint8Array, words: string) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const view = page.getViewport({ scale: 1 });
  const items = (await page.getTextContent()).items.flatMap((item) => ("str" in item && item.str.includes(words) ? [item as { transform: number[]; width: number }] : []));
  return items.map(({ transform: [a, b, , , x, y], width }) => {
    const size = Math.hypot(a!, b!);
    const start = view.convertToViewportPoint(x!, y!);
    const end = view.convertToViewportPoint(x! + (a! / size) * width, y! + (b! / size) * width);
    return { left: start[0]!, right: end[0]!, base: start[1]!, tilt: Math.abs(end[1]! - start[1]!), size, view: { width: view.width, height: view.height } };
  });
}

async function onePage(turn: number, cropped: boolean): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  page.setRotation(degrees(turn));
  if (cropped) page.setCropBox(40, 60, 500, 700);
  return doc.save();
}

describe("the ID printed under a signature", () => {
  it("is there once, upright and wholly inside the signature's own box, on any page and for any box a field may have", async () => {
    const png = makeRealPng(120, 40);
    const part = (least: number, most: number) => fc.integer({ min: least * 10_000, max: most * 10_000 }).map((n) => n / 10_000);
    const box: fc.Arbitrary<Box> = fc
      .record({ w: part(0.02, 0.6), h: part(0.01, 0.2), x: part(0, 1), y: part(0, 1) })
      .map(({ w, h, x, y }) => ({ widthPercent: w, heightPercent: h, xPercent: x * (1 - w), yPercent: y * (1 - h) }));
    await fc.assert(
      fc.asyncProperty(box, fc.constantFrom(0, 90, 180, 270), fc.boolean(), async (at, turn, cropped) => {
        const stamped = await stampSignedPdf(await onePage(turn, cropped), [{ ...at, pageNumber: 1, kind: "image", png, signatureId: ID }]);
        const found = await places(stamped, ID);
        expect(found).toHaveLength(1);
        const { left, right, base, tilt, size, view } = found[0]!;
        const near = 0.2;
        expect(tilt).toBeLessThan(near);
        expect(left).toBeGreaterThanOrEqual(at.xPercent * view.width - near);
        expect(right).toBeLessThanOrEqual((at.xPercent + at.widthPercent) * view.width + near);
        expect(base - size).toBeGreaterThanOrEqual(at.yPercent * view.height - near);
        expect(base + size * 0.25).toBeLessThanOrEqual((at.yPercent + at.heightPercent) * view.height + near);
      }),
      { numRuns: 60 },
    );
  }, 120_000);

  it("never touches a word or a line of the page, drawn or of underscores, and leaves the signature its part: there is no ID when there is no room", async () => {
    const png = makeRealPng(120, 40);
    const part = (least: number, most: number) => fc.integer({ min: least * 10_000, max: most * 10_000 }).map((n) => n / 10_000);
    const mark = fc.record({ kind: fc.constantFrom("words", "underscores", "rule", "frame"), x: part(0, 0.5), y: part(0, 0.98) });
    let printed = 0;
    await fc.assert(
      fc.asyncProperty(part(0.1, 0.5), part(0.02, 0.12), fc.array(mark, { minLength: 1, maxLength: 4 }), fc.constantFrom(0, 90, 180, 270), async (w, h, marks, turn) => {
        const at = { xPercent: 0.2, yPercent: 0.4, widthPercent: w, heightPercent: h };
        const doc = await PDFDocument.create();
        const page = doc.addPage([595.28, 841.89]);
        page.setRotation(degrees(turn));
        const font = await doc.embedFont("Times-Roman");
        const view = mapViewToPage(page);
        // Each mark in points of the page as it is seen, somewhere at the box.
        const ink = marks.map(({ kind, x, y }) => {
          const left = (0.2 + x * w) * view.viewWidth;
          const base = (0.4 + y * h) * view.viewHeight;
          const start = view.toPage(left, base);
          const text = kind === "underscores" ? "______________" : "ZZ Tan Siti";
          if (kind === "words" || kind === "underscores") {
            page.drawText(text, { ...start, size: 11, font, rotate: degrees(view.rotation) });
            return { left, right: left + font.widthOfTextAtSize(text, 11), top: base - (kind === "words" ? 7 : 0), bottom: base + (kind === "words" ? 0 : 1.5) };
          }
          const wide = kind === "rule" ? 90 : 60;
          const end = view.toPage(left + wide, base);
          page.drawLine({ start, end, thickness: 0.7 });
          if (kind === "frame") page.drawLine({ start: view.toPage(left, base - 14), end: view.toPage(left + wide, base - 14), thickness: 0.7 });
          return { left, right: left + wide, top: base, bottom: base };
        });
        const stamped = await stampSignedPdf(await doc.save(), [{ ...at, pageNumber: 1, kind: "image", png, signatureId: ID }]);
        const [found] = await places(stamped, ID);
        if (!found) return;
        printed += 1;
        expect(found.base - found.size).toBeGreaterThanOrEqual((0.4 + h / 3) * view.viewHeight - 0.5);
        for (const one of ink) {
          const beside = one.right <= found.left || one.left >= found.right;
          expect(beside || one.bottom <= found.base - found.size * 0.72 || one.top >= found.base).toBe(true);
        }
      }),
      { numRuns: 80 },
    );
    expect(printed).toBeGreaterThan(30);
  }, 180_000);

  // Found in a picture of a signed resolution: the line to sign on went through the ID.
  it("stands above the line to sign on, which is at the foot of the box of a signature block", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);
    page.drawText("______________________________", { x: 60, y: 500, size: 11, font: await doc.embedFont("Times-Roman") });
    // From 532 down to 497 points above the foot of the page: the line is the last of it.
    const box = { xPercent: 60 / 595.28, widthPercent: 210 / 595.28, yPercent: (841.89 - 532) / 841.89, heightPercent: 35 / 841.89 };
    const [found] = await places(await stampSignedPdf(await doc.save(), [{ ...box, pageNumber: 1, kind: "image", png: makeRealPng(120, 40), signatureId: ID }]), ID);
    expect(841.89 - found!.base).toBeGreaterThan(500);
  });

  it("prints nothing for a picture without one: initials, and a signature from before there were IDs", async () => {
    const at = { xPercent: 0.1, yPercent: 0.1, widthPercent: 0.3, heightPercent: 0.05, pageNumber: 1, kind: "image" as const, png: makeRealPng(120, 40) };
    expect(await places(await stampSignedPdf(await onePage(0, false), [at, { ...at, signatureId: null }]), "SIG")).toEqual([]);
  });
});
