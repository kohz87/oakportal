import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { visualSegments } from "@/lib/pdf-fonts/visual-segments";
import { stampSignedPdf, type StampPlacement } from "./stamp-signed-pdf";

// Records every line the stamp draws, with the direction it was laid out in; drawing itself is the real one.
const drawn = vi.hoisted(() => [] as { text: string; base: string | undefined }[]);
vi.mock("@/lib/pdf-fonts", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/pdf-fonts")>();
  return {
    ...real,
    createPdfFontSet: async (...args: Parameters<typeof real.createPdfFontSet>) => {
      const set = await real.createPdfFontSet(...args);
      const draw: typeof set.draw = (page, text, options) => {
        drawn.push({ text, base: options.baseDirection });
        set.draw(page, text, options);
      };
      return { ...set, draw };
    },
  };
});

const A4: [number, number] = [595.28, 841.89];
const TOLERANCE = 1;

interface Item {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

// Renders the stamped PDF back through pdf.js: every text item with its start and end, read as the viewer shows it.
async function readBack(bytes: Uint8Array) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const items = content.items.filter((i) => "str" in i && i.str !== "") as Item[];
  return { viewport, items };
}

async function stampOnPage(placements: StampPlacement[], rotation = 0, crop?: [number, number, number, number]) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage(A4);
  if (rotation) page.setRotation(degrees(rotation));
  if (crop) page.setCropBox(...crop);
  return stampSignedPdf(await pdf.save(), placements);
}

// The ink of every text item must lie inside the box and inside the page. pdf.js gives the em size as the height; Latin
// glyphs reach at most 0.8 em above the baseline and 0.2 em below it, so those are the corners checked.
function expectInBounds(items: Item[], viewport: { width: number; height: number; convertToViewportPoint: (x: number, y: number) => number[] }, box: { x: number; y: number; w: number; h: number }) {
  const inside = (px: number, py: number) =>
    px >= box.x - TOLERANCE && px <= box.x + box.w + TOLERANCE && py >= box.y - TOLERANCE && py <= box.y + box.h + TOLERANCE;
  const onPage = (px: number, py: number) => px >= -TOLERANCE && px <= viewport.width + TOLERANCE && py >= -TOLERANCE && py <= viewport.height + TOLERANCE;
  for (const item of items) {
    const [a, b, c, d] = item.transform as [number, number, number, number, number, number];
    const ux = a / Math.hypot(a, b);
    const uy = b / Math.hypot(a, b);
    const nx = c / Math.hypot(c, d);
    const ny = d / Math.hypot(c, d);
    const start = [item.transform[4]!, item.transform[5]!];
    const end = [start[0]! + ux * item.width, start[1]! + uy * item.width];
    for (const p of [start, end]) {
      const at = (em: number) => [p[0]! + nx * item.height * em, p[1]! + ny * item.height * em];
      for (const q of [at(-0.2), at(0.8)]) {
        const [vx, vy] = viewport.convertToViewportPoint(q[0]!, q[1]!);
        expect(onPage(vx!, vy!), item.str).toBe(true);
        expect(inside(vx!, vy!), item.str).toBe(true);
      }
    }
  }
}

const NAME = "Harbourline Meridian Shipping and Logistics Holdings Company of Singapore Private Limited SG";
const nameBox = { kind: "text" as const, pageNumber: 1, xPercent: 0.72, yPercent: 0.3, widthPercent: 0.19, heightPercent: 0.05, text: NAME };

function boxOn(viewport: { width: number; height: number }, p: { xPercent: number; yPercent: number; widthPercent: number; heightPercent: number }) {
  return { x: p.xPercent * viewport.width, y: p.yPercent * viewport.height, w: p.widthPercent * viewport.width, h: p.heightPercent * viewport.height };
}

describe("stampSignedPdf: text stays inside its box and the page", () => {
  it("fits the 92-character company name in a box 19% wide at 72% across, on visible bounds and in extracted text", async () => {
    const { viewport, items } = await readBack(await stampOnPage([nameBox]));
    expectInBounds(items, viewport, boxOn(viewport, nameBox));
    expect(items.map((i) => i.str).join("").replace(/\s/g, "")).toBe(NAME.replace(/\s/g, ""));
  });

  it("keeps the name inside the box on a page rotated 90 and cropped", async () => {
    const { viewport, items } = await readBack(await stampOnPage([nameBox], 90, [20, 30, 500, 700]));
    expectInBounds(items, viewport, boxOn(viewport, nameBox));
    expect(items.map((i) => i.str).join("").replace(/\s/g, "")).toBe(NAME.replace(/\s/g, ""));
  });

  it("keeps the name inside the box on a cropped page that is not rotated", async () => {
    const { viewport, items } = await readBack(await stampOnPage([nameBox], 0, [20, 30, 500, 700]));
    expect(viewport.width).toBe(500);
    expectInBounds(items, viewport, boxOn(viewport, nameBox));
    expect(items.map((i) => i.str).join("").replace(/\s/g, "")).toBe(NAME.replace(/\s/g, ""));
  });

  it("breaks a long name in a narrow but tall box and prints all of it inside", async () => {
    const box = { kind: "text" as const, pageNumber: 1, xPercent: 0.3, yPercent: 0.4, widthPercent: 0.08, heightPercent: 0.05, text: "Balasubramaniam" };
    const { viewport, items } = await readBack(await stampOnPage([box]));
    expect(items.length).toBeGreaterThan(1);
    expect(items.map((i) => i.str).join("")).toBe(box.text);
    for (const item of items) expect(Math.hypot(item.transform[0]!, item.transform[1]!)).toBeCloseTo(6, 1);
    expectInBounds(items, viewport, boxOn(viewport, box));
  });

  it("keeps the name inside the box on a page rotated 270", async () => {
    const { viewport, items } = await readBack(await stampOnPage([nameBox], 270));
    expectInBounds(items, viewport, boxOn(viewport, nameBox));
    expect(items.map((i) => i.str).join("").replace(/\s/g, "")).toBe(NAME.replace(/\s/g, ""));
  });

  it("draws a short name at 12 points on the baseline the old formula gave", async () => {
    const box = { kind: "text" as const, pageNumber: 1, xPercent: 0.1, yPercent: 0.2, widthPercent: 0.4, heightPercent: 0.05, text: "Mei Ling Tan" };
    const { viewport, items } = await readBack(await stampOnPage([box]));
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(Math.hypot(item.transform[0]!, item.transform[1]!)).toBeCloseTo(12, 1);
    const boxH = 0.05 * viewport.height;
    const top = 0.2 * viewport.height;
    const [, baselineY] = viewport.convertToViewportPoint(item.transform[4]!, item.transform[5]!);
    expect(Math.abs(baselineY! - (top + (boxH + 12) / 2 - 2.4))).toBeLessThanOrEqual(TOLERANCE);
  });

  it("resolves a legacy 500-character answer in a tiny box, prints every character and stays in bounds", async () => {
    const text = "abcdefghij".repeat(50);
    const box = { kind: "text" as const, pageNumber: 1, xPercent: 0.3, yPercent: 0.4, widthPercent: 0.05, heightPercent: 0.03, text };
    const { viewport, items } = await readBack(await stampOnPage([box]));
    expect(items.map((i) => i.str).join("").replace(/\s/g, "")).toBe(text);
    expectInBounds(items, viewport, boxOn(viewport, box));
  });

  it("prints a 300-character unbroken word in its box, with every character and in bounds", async () => {
    const text = "W".repeat(300);
    const box = { kind: "text" as const, pageNumber: 1, xPercent: 0.3, yPercent: 0.4, widthPercent: 0.2, heightPercent: 0.04, text };
    const { viewport, items } = await readBack(await stampOnPage([box]));
    expect(items.map((i) => i.str).join("").replace(/\s/g, "")).toBe(text);
    expectInBounds(items, viewport, boxOn(viewport, box));
  });
});

describe("stampSignedPdf: a wrapped right-to-left answer", () => {
  it("keeps the answer's direction on every row, including one that starts with a Latin word", async () => {
    const words = Array.from({ length: 4 }, () => "مرحبا").join(" ");
    drawn.length = 0;
    await stampOnPage([{ kind: "text", pageNumber: 1, xPercent: 0.1, yPercent: 0.3, widthPercent: 0.2, heightPercent: 0.12, text: words + " ABC Ltd شركة عقد" }]);
    // The second row starts with the Latin words.
    expect(drawn.map((row) => row.text.replace(/[\u200F\u2068\u2069]/g, ""))).toEqual([words, "ABC Ltd شركة عقد"]);
    for (const row of drawn) expect(row.text.startsWith("\u2068\u200F")).toBe(true);
    // The row reads right to left, so the Latin words it starts with sit to the right of the Arabic that follows them.
    const second = drawn[1]!;
    const seen = visualSegments(second.text, second.base === "ltr" ? "ltr" : "auto").map((s) => s.text).join("|");
    expect(seen).toContain("ABC");
    expect(seen.indexOf("شركة")).toBeLessThan(seen.indexOf("ABC"));
  });
});
