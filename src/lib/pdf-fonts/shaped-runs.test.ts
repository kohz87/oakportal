import fontkit from "@pdf-lib/fontkit";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, decodePDFRawStream, degrees, rgb } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { stampSignedPdf } from "@/server/esigning/public/stamp-signed-pdf";
import { createPdfFontSet } from "./create-font-set";
import type { FontReport } from "./types";

const FONTS = path.join(process.cwd(), "assets", "fonts");

interface Face {
  unitsPerEm: number;
  getGlyph(id: number): { path: { commands: unknown[] } };
  layout(
    text: string,
    features: undefined,
    script: undefined,
    language: undefined,
    direction: "rtl" | "ltr",
  ): { glyphs: { id: number; path: { commands: unknown[] } }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] };
}

function open(bytes: Uint8Array): Face {
  return fontkit.create(Buffer.from(bytes)) as unknown as Face;
}

// Cases: text, bundled font file, and the direction fontkit is asked for (Arabic runs right to left).
const CASES: [string, string, "rtl" | "ltr"][] = [
  ["محمد", "NotoSansArabic-Variable.ttf", "rtl"],
  ["مُحَمَّد", "NotoSansArabic-Variable.ttf", "rtl"],
  ["क्षत्रिय", "NotoSansDevanagari-Variable.ttf", "ltr"],
  ["र्क", "NotoSansDevanagari-Variable.ttf", "ltr"],
  ["कि", "NotoSansDevanagari-Variable.ttf", "ltr"],
  ["அருண்", "NotoSansTamil-Variable.ttf", "ltr"],
  // Kerned: the shaped width differs from the sum of the plain glyph widths.
  ["ريم", "NotoSansArabic-Variable.ttf", "rtl"],
];

// Draws the text through the font set, saves, and returns the page's content operators and the font it used.
async function draw(text: string, o: { size?: number; rotate?: number } = {}): Promise<{ bytes: Uint8Array; report: FontReport }> {
  const doc = await PDFDocument.create();
  const report: FontReport = { unsupported: new Set() };
  const fonts = await createPdfFontSet(doc, report);
  await fonts.prepare([text]);
  const page = doc.addPage([500, 200]);
  fonts.draw(page, text, { x: 10, y: 100, size: o.size ?? 20, color: rgb(0, 0, 0), rotate: o.rotate ? degrees(o.rotate) : undefined });
  return { bytes: await doc.save(), report };
}

interface Drawn {
  glyphs: { cid: number; x: number; y: number }[];
  actualText: string | null;
  widths: Map<number, number>;
  fontBytes: Uint8Array;
  tm: number[];
}

// Reads the drawn CIDs with their pen positions from the TJ numbers, Ts rises and the W widths of the font.
async function readDrawn(bytes: Uint8Array): Promise<Drawn> {
  const doc = await PDFDocument.load(bytes);
  const page = doc.getPage(0);
  const contents = page.node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray().map((r) => doc.context.lookup(r)) : [contents];
  const content = streams.map((s) => Buffer.from(decodePDFRawStream(s as PDFRawStream).decode()).toString("latin1")).join("\n");
  const fontDict = page.node.Resources()!.lookup(PDFName.of("Font")) as PDFDict;
  const tm = /([-\d. ]+) Tm/.exec(content)![1].trim().split(/\s+/).map(Number);
  const size = Number(/\/[^\s/]+ ([\d.]+) Tf/.exec(content)![1]);
  const actual = /\/ActualText <([0-9A-Fa-f]+)>/.exec(content);
  // PDF text strings are UTF-16 big-endian after a byte order mark.
  const actualText = actual ? Buffer.from(actual[1], "hex").subarray(2).swap16().toString("utf16le") : null;

  // The first embedded (Type0) font used; Helvetica has no descendant font to read.
  const fontName = [...content.matchAll(/\/([^\s/]+) [\d.]+ Tf/g)]
    .map((m) => m[1])
    .find((name) => (doc.context.lookup(fontDict.get(PDFName.of(name))) as PDFDict).has(PDFName.of("DescendantFonts")));
  if (!fontName) return { glyphs: [], actualText, widths: new Map(), fontBytes: new Uint8Array(), tm };
  const font = doc.context.lookup(fontDict.get(PDFName.of(fontName))) as PDFDict;
  const descendant = doc.context.lookup((font.lookup(PDFName.of("DescendantFonts")) as PDFArray).get(0)) as PDFDict;
  const w = descendant.lookup(PDFName.of("W")) as PDFArray;
  const widths = new Map<number, number>();
  for (let i = 0; i < w.size(); ) {
    const first = (w.get(i) as PDFNumber).asNumber();
    const second = w.get(i + 1);
    if (second instanceof PDFArray) {
      for (let k = 0; k < second.size(); k++) widths.set(first + k, (second.get(k) as PDFNumber).asNumber());
      i += 2;
    } else {
      const last = (second as PDFNumber).asNumber();
      for (let c = first; c <= last; c++) widths.set(c, (w.get(i + 2) as PDFNumber).asNumber());
      i += 3;
    }
  }
  const descriptor = doc.context.lookup(descendant.get(PDFName.of("FontDescriptor"))) as PDFDict;
  const fontFile = doc.context.lookup(descriptor.get(PDFName.of("FontFile2"))) as PDFRawStream;

  const glyphs: { cid: number; x: number; y: number }[] = [];
  let pen = tm[4];
  let rise = 0;
  for (const ops of content.matchAll(/\[([^\]]*)\] TJ|(-?[\d.]+) Ts/g)) {
    if (ops[2] !== undefined) {
      rise = Number(ops[2]);
      continue;
    }
    for (const part of ops[1].matchAll(/<([0-9A-Fa-f]{4})>|(-?[\d.]+)/g)) {
      if (part[2] !== undefined) {
        pen -= (Number(part[2]) * size) / 1000;
        continue;
      }
      const cid = parseInt(part[1], 16);
      glyphs.push({ cid, x: pen, y: tm[5] + rise });
      pen += ((widths.get(cid) ?? 0) * size) / 1000;
    }
  }
  return { glyphs, actualText, widths, fontBytes: decodePDFRawStream(fontFile).decode(), tm };
}

describe("shaped runs", () => {
  for (const [text, file, direction] of CASES) {
    it(`draws "${text}" with the glyph outlines fontkit lays out`, async () => {
      const { bytes } = await draw(text);
      const drawn = await readDrawn(bytes);
      const embedded = open(drawn.fontBytes);
      const source = open(new Uint8Array(readFileSync(path.join(FONTS, file))));
      const expected = source.layout(text, undefined, undefined, undefined, direction).glyphs;
      expect(drawn.glyphs.map((g) => embedded.getGlyph(g.cid).path.commands)).toEqual(expected.map((g) => g.path.commands));
    });

    it(`places "${text}" where fontkit's positions say`, async () => {
      const size = 20;
      const { bytes } = await draw(text, { size });
      const drawn = await readDrawn(bytes);
      const source = open(new Uint8Array(readFileSync(path.join(FONTS, file))));
      const layout = source.layout(text, undefined, undefined, undefined, direction);
      let pen = 10;
      layout.positions.forEach((p, i) => {
        const scale = size / source.unitsPerEm;
        expect(Math.abs(drawn.glyphs[i].x - (pen + p.xOffset * scale))).toBeLessThan(0.01);
        expect(Math.abs(drawn.glyphs[i].y - (100 + p.yOffset * scale))).toBeLessThan(0.01);
        pen += p.xAdvance * scale;
      });
    });

    it(`keeps the text for "${text}" in ActualText`, async () => {
      const { bytes } = await draw(text);
      expect((await readDrawn(bytes)).actualText).toBe(text);
    });
  }

  it("draws joined Arabic letters, not the isolated forms", async () => {
    const drawn = await readDrawn((await draw("محمد")).bytes);
    const source = open(new Uint8Array(readFileSync(path.join(FONTS, "NotoSansArabic-Variable.ttf"))));
    const word = source.layout("محمد", undefined, undefined, undefined, "rtl").glyphs.map((g) => g.id);
    const isolated = source.layout("م", undefined, undefined, undefined, "rtl").glyphs[0].id;
    expect(drawn.glyphs.length).toBe(4);
    expect(word).not.toContain(isolated);
    expect(word.length).toBe(drawn.glyphs.length);
  });

  it("draws Arabic-Indic ١ to the left of ٢", async () => {
    const drawn = await readDrawn((await draw("١٢")).bytes);
    expect(drawn.glyphs[0].x).toBeLessThan(drawn.glyphs[1].x);
  });

  it("reports nothing unsupported in a mixed line", async () => {
    expect((await draw("Ali محمد 12")).report.unsupported.size).toBe(0);
  });

  it("shapes Arabic on a stamped PDF too", async () => {
    const blank = await PDFDocument.create();
    blank.addPage([500, 200]);
    const box = { kind: "text" as const, pageNumber: 1, xPercent: 0.1, yPercent: 0.4, widthPercent: 0.6, heightPercent: 0.2, text: "محمد" };
    const drawn = await readDrawn(await stampSignedPdf(await blank.save(), [box]));
    const source = open(new Uint8Array(readFileSync(path.join(FONTS, "NotoSansArabic-Variable.ttf"))));
    const embedded = open(drawn.fontBytes);
    const expected = source.layout("محمد", undefined, undefined, undefined, "rtl").glyphs;
    expect(drawn.glyphs.map((g) => embedded.getGlyph(g.cid).path.commands)).toEqual(expected.map((g) => g.path.commands));
    expect(drawn.actualText).toBe("محمد");
  });

  it("turns shaped glyphs with a 90 degree draw", async () => {
    const drawn = await readDrawn((await draw("محمد", { rotate: 90 })).bytes);
    expect(drawn.tm.slice(0, 4).map((n) => Math.round(n))).toEqual([0, 1, -1, 0]);
  });

  it("measures a shaped word by its fontkit advances", async () => {
    const doc = await PDFDocument.create();
    const fonts = await createPdfFontSet(doc);
    await fonts.prepare(CASES.map(([text]) => text));
    for (const [text, file, direction] of CASES) {
      const source = open(new Uint8Array(readFileSync(path.join(FONTS, file))));
      const advances = source.layout(text, undefined, undefined, undefined, direction).positions.reduce((sum, p) => sum + p.xAdvance, 0);
      expect(fonts.measure(text, 20)).toBeCloseTo((advances * 20) / source.unitsPerEm, 6);
    }
  });

  it("writes no ActualText for plain Latin", async () => {
    expect((await readDrawn((await draw("Ann Lee")).bytes)).actualText).toBeNull();
  });

  it("puts the bidi controls of an isolate outside the output", async () => {
    const { report } = await draw("⁨محمد⁩");
    expect(report.unsupported.size).toBe(0);
  });

  it("writes the rotated text matrix for a draw at 90 degrees", async () => {
    const drawn = await readDrawn((await draw("Ann", { size: 20 })).bytes);
    const rotated = await readDrawn((await draw("Ann", { size: 20, rotate: 90 })).bytes);
    expect(drawn.tm.slice(0, 4)).toEqual([1, 0, 0, 1]);
    expect(rotated.tm[0]).toBeCloseTo(0, 6);
    expect(rotated.tm[1]).toBeCloseTo(1, 6);
  });

  // pdf.js (Firefox) ignores ActualText and reads ToUnicode. These are what it returns; Devanagari comes out in visual order
  // because its pre-base vowel is drawn before its consonant and its reph after it. That order in the result is also the
  // check, independent of fontkit's layout, that the glyphs were drawn in that order.
  const EXTRACTED: [string, string][] = [
    ["محمد", "محمد"],
    ["مُحَمَّد", "مُحَمَّد"],
    ["क्षत्रिय", "क्षित्रय"],
    ["र्क", "कर्"],
    ["कि", "िक"],
    ["அருண்", "அருண்"],
    // A Tamil vowel drawn before its consonant also comes out in visual order.
    ["கற்பனை", "கற்பைன"],
    // Words of a right-to-left phrase come out in reverse order, and digits beside Arabic move with the drawn order.
    ["سمير الوهمي", "الوهمي سمير"],
    ["Ali محمد علي 12", "Ali 12 علي محمد"],
  ];
  for (const [text, want] of EXTRACTED) {
    it(`pdf.js reads "${text}" as "${want}"`, async () => {
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const doc = await pdfjs.getDocument({ data: (await draw(text)).bytes, useSystemFonts: false, verbosity: 0 }).promise;
      const content = await (await doc.getPage(1)).getTextContent();
      expect(content.items.map((item) => ("str" in item ? item.str : "")).join("")).toBe(want);
    });
  }
});
