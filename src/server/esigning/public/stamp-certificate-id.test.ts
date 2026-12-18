import { PDFDocument, concatTransformationMatrix, degrees, popGraphicsState, pushGraphicsState } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { stampSignedPdf } from "./stamp-signed-pdf";
import { stampCertificateId } from "./stamp-certificate-id";

vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: vi.fn() }));

const ID = "OAK-TEST-0001";
const LABEL = "Certificate ID: " + ID;
const MARKS = /[⁦-⁩]/g;

interface Placed {
  viewport: { width: number; height: number; convertToViewportPoint: (x: number, y: number) => number[] };
  pageText: string;
  // The item that holds the ID: its start and end in viewer coordinates.
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  width?: number;
}

interface PdfText {
  str: string;
  transform: number[];
  width: number;
}

async function readPages(bytes: Uint8Array): Promise<Placed[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const pages: Placed[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items = content.items.filter((item) => "str" in item) as unknown as PdfText[];
    const pageText = items
      .map((item) => item.str)
      .join(" ")
      .replace(MARKS, "")
      .replace(/\s+/g, " ");
    const hit = items.find((item) => item.str.replace(MARKS, "").includes("Certificate ID"));
    const placed: Placed = { viewport, pageText };
    if (hit) {
      const [ux, uy] = [hit.transform[0]!, hit.transform[1]!];
      const len = Math.hypot(ux, uy) || 1;
      const start = viewport.convertToViewportPoint(hit.transform[4]!, hit.transform[5]!);
      const end = viewport.convertToViewportPoint(
        hit.transform[4]! + (ux / len) * hit.width,
        hit.transform[5]! + (uy / len) * hit.width,
      );
      placed.start = { x: start[0]!, y: start[1]! };
      placed.end = { x: end[0]!, y: end[1]! };
      placed.width = hit.width;
    }
    pages.push(placed);
  }
  return pages;
}

const count = (text: string, needle: string) => text.split(needle).length - 1;

async function twoPageDoc(sizes: [number, number][]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const size of sizes) doc.addPage(size);
  return doc.save();
}

describe("certificate ID on signed pages", () => {
  it("prints the ID once on every page", async () => {
    const bytes = await twoPageDoc([
      [841.89, 595.28],
      [300, 300],
      [595.28, 841.89],
    ]);
    const stamped = await stampSignedPdf(bytes, [], undefined, ID);
    const pages = await readPages(stamped);
    expect(pages).toHaveLength(3);
    for (const page of pages) expect(count(page.pageText, LABEL)).toBe(1);
    const before = await PDFDocument.load(bytes);
    const after = await PDFDocument.load(stamped);
    expect(after.getPages().map((p) => [p.getWidth(), p.getHeight()])).toEqual(
      before.getPages().map((p) => [p.getWidth(), p.getHeight()]),
    );
  }, 120_000);

  it("sits bottom-left as the viewer shows it, upright, on turned and cropped pages", async () => {
    const doc = await PDFDocument.create();
    for (const turn of [0, 90, 180, 270] as const) {
      doc.addPage([400, 300]).setRotation(degrees(turn));
    }
    const cropped = doc.addPage([500, 600]);
    cropped.setCropBox(50, 60, 400, 500);
    const stamped = await stampSignedPdf(await doc.save(), [], undefined, ID);
    const pages = await readPages(stamped);
    expect(pages).toHaveLength(5);
    for (const page of pages) {
      expect(page.start!.x).toBeCloseTo(24, 0);
      expect(page.start!.y).toBeCloseTo(page.viewport.height - 12, 0);
      expect(page.end!.y).toBeCloseTo(page.start!.y, 0);
      expect(page.end!.x).toBeGreaterThan(page.start!.x);
    }
  }, 120_000);

  // Uploaded files may end with the page's transform still changed, also with one save or restore too many.
  it("sits in the same place when the page's own content leaves the transform changed", async () => {
    const moved = concatTransformationMatrix(2, 0, 0, -2, 100, 300);
    const doc = await PDFDocument.create();
    for (const operators of [[moved], [moved, pushGraphicsState()], [popGraphicsState(), moved]]) {
      doc.addPage([595.28, 841.89]).pushOperators(...operators);
    }
    const pages = await readPages(await stampSignedPdf(await doc.save(), [], undefined, ID));
    expect(pages).toHaveLength(3);
    for (const page of pages) {
      expect(page.start!.x).toBeCloseTo(24, 0);
      expect(page.start!.y).toBeCloseTo(page.viewport.height - 12, 0);
      expect(page.end!.y).toBeCloseTo(page.start!.y, 0);
      expect(page.end!.x).toBeGreaterThan(page.start!.x);
    }
  }, 120_000);

  it("adds nothing when no ID is given", async () => {
    const bytes = await twoPageDoc([[595.28, 841.89]]);
    const stamped = await stampSignedPdf(bytes, []);
    for (const page of await readPages(stamped)) expect(page.pageText).not.toContain("Certificate ID");
  }, 120_000);

  it("leaves a page it cannot draw on and still stamps the others", async () => {
    vi.mocked(logUnexpectedError).mockClear();
    const doc = await PDFDocument.create();
    doc.addPage([595.28, 841.89]);
    doc.addPage([595.28, 841.89]);
    const draw = vi.fn().mockImplementationOnce(() => {
      throw new Error("x");
    });
    const fonts = { draw } as never;
    expect(() => stampCertificateId(doc, fonts, ID)).not.toThrow();
    expect(draw).toHaveBeenCalledTimes(2);
    expect(logUnexpectedError).toHaveBeenCalledTimes(1);
  }, 120_000);
});
