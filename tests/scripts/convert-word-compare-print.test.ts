import { afterEach, describe, expect, it } from "vitest";
import type { PrintCase } from "../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { compareLines } from "../../scripts/migration/convert-word/compare-lines";
import { comparePrint } from "../../scripts/migration/convert-word/compare-print";
import { linePlaces } from "../../scripts/migration/convert-word/line-places";
import { pdfLetters } from "../../scripts/migration/convert-word/pdf-letters";
import { printResultText } from "../../scripts/migration/convert-word/print-result-text";
import type { PdfLine } from "../../scripts/migration/convert-word/read-pdf-lines";
import { strayStrokes } from "../../scripts/migration/convert-word/stray-strokes";
import type { PdfBox } from "../../scripts/migration/convert-word/read-pdf-marks";
import { convertSample } from "../helpers/convert-sample";
import { canPrintBoth } from "../helpers/can-print-both";
import { printableWord } from "../helpers/printable-word";
import { wordSample } from "../helpers/word-sample";

const W = wordSample();
const PT = 72 / 25.4;
type Look = { font?: string; size?: number; dark?: boolean };
// A line of text whose letters are 2 mm wide each.
const at = (text: string, y: number, page = 1, x = 25, { font = "AAAAAA+LiberationSans", size = 10, dark = true }: Look = {}): PdfLine => {
  const letters = [...text].flatMap((char, index) => pdfLetters({ char, x: (x + 2 * index) * PT, end: 0, y: y * PT, font, size, dark }));
  return { page, x, end: x + 2 * text.length, y, text, letters };
};
const compare = (word: PdfLine[], made: PdfLine[]) => compareLines({ pages: Math.max(...word.map((one) => one.page)), lines: word, drawn: [] }, { pages: Math.max(...made.map((one) => one.page)), lines: made, drawn: [] });
const same: Omit<PrintCase, "answers"> = { wordPages: 1, madePages: 1, lines: 5, shiftMm: 0, differ: 0, drawn: 0, strokes: [], where: [], starts: [] };
const stray = (word: PdfBox[], made: PdfBox[], lines: PdfLine[] = []) => strayStrokes({ pages: 1, lines, drawn: [word] }, { pages: 1, lines, drawn: [made] });

describe("comparing two prints", () => {
  const word = [at("ZZ one", 30), at("ZZ two and", 40), at("three", 50), at("ZZ four", 60), at("ZZ five", 70)];

  it("counts a line that moved too far, one on another page, one that broke at another word, and one that is in one print only", () => {
    expect(compare(word, word)).toEqual(same);
    // Spaces and bullets are written in many ways.
    expect(compare([at("•ZZ one", 30)], [at("\uf0b7ZZ one", 31.9)])).toMatchObject({ shiftMm: 1.9, differ: 0 });
    expect(compare(word, [at("ZZ one", 30), at("ZZ two", 40), at("and three", 50), at("ZZ four", 63.4), at("ZZ five", 26, 2)])).toMatchObject({
      madePages: 2, lines: 5, shiftMm: 3.4, differ: 4,
      where: [{ how: "broke elsewhere", count: 4 }, { how: "moved down", count: 1 }, { how: "other page", count: 1 }], starts: [{ count: 1, mm: 3.4 }],
    });
    expect(compare(word, [...word, at("ZZ more", 80)])).toMatchObject({ lines: 6, differ: 1 });
  });

  it("sees a column of a table that moved though the line begins where it did, and letters that look different", () => {
    const columns = (x: number) => ({ ...at("ZZ", 30), letters: [...at("ZZ", 30).letters, ...at("held", 30, 1, x).letters] });
    expect(compare([columns(90)], [columns(95)])).toMatchObject({ shiftMm: 5, differ: 1, where: [{ how: "moved sideways" }] });
    for (const look of [{ font: "AAAAAA+LiberationSans-Bold" }, { font: "AAAAAA+LiberationSans-Italic" }, { font: "AAAAAA+LiberationSerif" }, { size: 11 }, { dark: false }]) {
      expect(compare([at("ZZ", 30)], [at("ZZ", 30, 1, 25, look)]), JSON.stringify(look)).toMatchObject({ differ: 1, where: [{ how: "looks different" }] });
    }
    expect(compare([at("ZZ", 30, 1, 25, { font: "ArialMT" })], [at("ZZ", 30)])).toMatchObject({ differ: 0 });
    expect(compare([at("•ZZ", 30)], [at("ZZ", 30, 1, 27)])).toMatchObject({ differ: 1 });
  });

  it("sees a drawn line that is gone, moved or short, however many pieces it is drawn in", () => {
    const lies = (left: number, right: number, y: number) => ({ left, right, top: y, bottom: y + 0.5 });
    expect(stray([lies(72, 500, 90)], [lies(72, 200, 90.2), lies(200, 500, 90)])).toEqual({ drawn: 0, strokes: [] });
    for (const [other, ...how] of [[[], "missing"], [[lies(72, 500, 97)], "moved"], [[lies(72, 400, 90)], "shorter"], [[lies(72, 560, 90)], "longer"], [[{ ...lies(72, 500, 90), bottom: 93 }], "thicker"], [[{ left: 72, right: 72.5, top: 190, bottom: 500 }], "missing", "extra"]] as [PdfBox[], ...string[]][]) {
      expect(stray([lies(72, 500, 90)], other)).toMatchObject({ drawn: 1, strokes: how.map((one) => ({ how: one, count: 1 })) });
    }
    // Fault 5: a frame of 1.5 pt that prints at 0.5 pt.
    const thick = (size: number) => ({ left: 72, right: 500, top: 90, bottom: 90 + size });
    for (const [one, other, drawn] of [[1.5, 0.5, 1], [0.5, 1.5, 1], [0.25, 1, 1], [1.5, 1, 0], [0.5, 0.75, 0]] as const) expect(stray([thick(one)], [thick(other)]).drawn, one + " and " + other).toBe(drawn);
    expect(stray([], [lies(72, 500, 90)])).toEqual({ drawn: 1, strokes: [{ kind: "line of a paragraph", how: "extra", count: 1 }] });
  });

  it("says what kind of drawn line differs, by what is around it", () => {
    const lies = (left: number, right: number, y: number) => ({ left, right, top: y, bottom: y + 0.5 });
    const words = [at("ZZ two and", 30)];
    const y = 30 * PT + 1.5;
    expect(stray([lies(25 * PT, 45 * PT, y)], [], words).strokes).toEqual([{ kind: "under words", how: "missing", count: 1 }]);
    expect(stray([lies(60 * PT, 90 * PT, y)], [], words).strokes).toEqual([{ kind: "beside words", how: "missing", count: 1 }]);
    expect(stray([lies(25 * PT, 90 * PT, y + 20)], [], words).strokes).toEqual([{ kind: "line of a paragraph", how: "missing", count: 1 }]);
    const upright = { left: 72, right: 72.5, top: 90, bottom: 190 };
    expect(stray([lies(72, 500, 90), upright], [upright]).strokes).toEqual([{ kind: "table edge", how: "missing", count: 1 }]);
  });

  it("says which kind of thing a line is in, by the page it was made from", () => {
    const kindOf = linePlaces('<main><h2>ZZ Title</h2><p>ZZ plain words that go on</p><p style="--oak-look:paragraph under=single,0.5,1"></p><p>ZZ Signed</p><ol><li><p>ZZ point</p></li></ol><p>ZZ To<span style="--oak-look:tab;">&#8203;</span>ZZ you</p><table><tbody><tr><td><p>ZZ left cell</p></td><td><p>ZZ right</p></td></tr></tbody></table><p>ZZ FIRST RESOLUTION</p></main>');
    const kinds = { "ZZ Title": "heading", "words that go": "plain", "ZZ Signed": "signature block", "1.ZZ point": "list", "ZZ ToZZ you": "tabbed", "left cellZZ right": "table row", "1.ZZ FIRST RESOLUTION": "resolution", "ZZ nowhere": "plain" };
    for (const [text, kind] of Object.entries(kinds)) expect([text, kindOf(at(text, 30))]).toEqual([text, kind]);
  });

  it("says it in numbers and fixed words only", () => {
    const one: PrintCase = { answers: "one person", wordPages: 1, madePages: 2, lines: 12, shiftMm: 3.4, differ: 1, drawn: 2, strokes: [{ kind: "table edge", how: "extra", count: 2 }], where: [{ kind: "table row", how: "moved down", count: 1 }], starts: [{ kind: "list", count: 1, mm: 3.4 }] };
    expect(printResultText({ cases: [one, { answers: "three people", ...same }] })).toEqual([
      "Print, one person: pages 1 in Word and 2 in Oakportal, largest shift 3.4 mm, 1 of 12 lines differs, 2 drawn lines not as in Word",
      "  1 in: table row, moved down",
      "  2 drawn: table edge, extra",
      "  shift starts at: list, 1 time, up to 3.4 mm",
      "Print, three people: pages 1 in Word and 1 in Oakportal, largest shift 0 mm, 0 of 5 lines differ",
    ]);
    expect(printResultText({ problem: "NO_LIBREOFFICE" })).toEqual(["Print: not compared: LibreOffice is not on this computer"]);
  });
});

describe.runIf(canPrintBoth())("when a program is not there", () => {
  const saved = { soffice: process.env.OAK_SOFFICE, chrome: process.env.OAK_CHROME };
  afterEach(() => {
    for (const [name, value] of [["OAK_SOFFICE", saved.soffice], ["OAK_CHROME", saved.chrome]] as const) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  it("it says which", async () => {
    const bytes = await printableWord(W.text("ZZ"));
    process.env.OAK_SOFFICE = "/nowhere/zz-soffice";
    expect(await comparePrint(bytes, await convertSample(bytes))).toEqual({ problem: "NO_LIBREOFFICE" });
    process.env.OAK_CHROME = "/nowhere/zz-chrome";
    expect(await comparePrint(bytes, await convertSample(bytes))).toEqual({ problem: "NO_CHROME" });
  });
});
