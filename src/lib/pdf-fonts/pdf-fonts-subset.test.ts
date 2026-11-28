import fontkit from "@pdf-lib/fontkit";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, PDFRawStream, decodePDFRawStream, rgb } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { createPdfFontSet } from "./create-font-set";
import type { FontReport } from "./types";

const FONTS = path.join(process.cwd(), "assets", "fonts");

interface Face {
  numGlyphs: number;
  glyphForCodePoint(cp: number): { path: { commands: unknown[] } };
  getGlyph(id: number): { path: { commands: unknown[] } };
}

function open(bytes: Uint8Array): Face {
  return fontkit.create(Buffer.from(bytes)) as unknown as Face;
}

// Every TrueType font file embedded in the PDF (FontFile2 streams), decoded.
async function embeddedFonts(bytes: Uint8Array): Promise<Uint8Array[]> {
  const doc = await PDFDocument.load(bytes);
  const out: Uint8Array[] = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const data = decodePDFRawStream(obj).decode();
    try {
      if (open(data).numGlyphs > 0) out.push(data);
    } catch {
      continue; // not a font (content stream, image)
    }
  }
  return out;
}

async function embed(text: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts = await createPdfFontSet(doc, { unsupported: new Set() });
  await fonts.prepare([text]);
  fonts.draw(doc.addPage([500, 200]), text, { x: 10, y: 100, size: 20, color: rgb(0, 0, 0) });
  return doc.save();
}

// Tamil is shaped (glyphs are substituted and reordered), so only the Chinese and Latin outlines map one to one to code points.
const CASES: [string, string, string, boolean][] = [
  ["Chinese", "NotoSansSC-Variable.ttf", "陈伟明", true],
  ["accented Latin", "NotoSans-Variable.ttf", "Nguyễn Văn Ł", true],
  ["Tamil", "NotoSansTamil-Variable.ttf", "அருண் குமார்", false],
];

describe("embedded font subsets", () => {
  for (const [label, file, text, compare] of CASES) {
    it("decodes every glyph outline of the " + label + " subset", async () => {
      const subsets = await embeddedFonts(await embed(text));
      expect(subsets.length).toBeGreaterThan(0);
      const source = open(new Uint8Array(readFileSync(path.join(FONTS, file))));
      const wanted = new Map<number, number>();
      for (const ch of text) {
        if ((ch.codePointAt(0) ?? 0) < 0x100) continue; // plain Latin-1 stays in Helvetica
        const n = source.glyphForCodePoint(ch.codePointAt(0) ?? 0).path.commands.length;
        wanted.set(n, (wanted.get(n) ?? 0) + 1);
      }
      // The subset whose outlines include the source ones is the one for this script (Tamil also embeds nothing else).
      let matched = false;
      for (const sub of subsets) {
        const face = open(sub);
        const counts: number[] = [];
        for (let i = 0; i < face.numGlyphs; i++) counts.push(face.getGlyph(i).path.commands.length); // throws on corrupt records
        const pool = new Map<number, number>();
        for (const c of counts) pool.set(c, (pool.get(c) ?? 0) + 1);
        if (!compare) matched = counts.some((c) => c > 0);
        else if ([...wanted].every(([n, k]) => (pool.get(n) ?? 0) >= k)) matched = true;
      }
      expect(matched).toBe(true);
    }, 60000);
  }
});

describe("missing font files", () => {
  it("prints ? and reports the characters instead of failing", async () => {
    const saved = process.env.OAK_FONTS_DIR;
    const { vi } = await import("vitest");
    vi.resetModules();
    vi.doMock("./font-files", async (orig) => {
      const real = await orig<typeof import("./font-files")>();
      return {
        ...real,
        loadNotoBytes: (key: "sans" | "tamil" | "sc") => {
          if (key === "sc") throw new Error("missing");
          return real.loadNotoBytes(key);
        },
      };
    });
    try {
      const { createPdfFontSet: create } = await import("./create-font-set");
      const doc = await PDFDocument.create();
      const report: FontReport = { unsupported: new Set() };
      const fonts = await create(doc, report);
      await fonts.prepare(["Ann 陈"]);
      fonts.draw(doc.addPage([300, 100]), "Ann 陈", { x: 10, y: 50, size: 12, color: rgb(0, 0, 0) });
      expect([...report.unsupported]).toEqual(["陈"]);
      await doc.save();
    } finally {
      vi.doUnmock("./font-files");
      if (saved === undefined) delete process.env.OAK_FONTS_DIR;
    }
  }, 60000);
});
