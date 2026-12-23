import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { chromePath } from "../../src/lib/pdf/chrome-path";
import { convertOakDoc } from "../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { compareLines } from "../../scripts/migration/convert-word/compare-lines";
import { comparePrint } from "../../scripts/migration/convert-word/compare-print";
import { printResultText } from "../../scripts/migration/convert-word/print-result-text";
import { printSamples } from "../../scripts/migration/convert-word/print-samples";
import { readPdfLines, type PdfLine } from "../../scripts/migration/convert-word/read-pdf-lines";
import { printableWord } from "../helpers/printable-word";
import { printOwnWordFile } from "../helpers/print-own-word-file";
import { wordSample } from "../helpers/word-sample";

// The real Chrome and LibreOffice: skipped where one of them is not installed.
const ready = existsSync(chromePath()) && spawnSync("soffice", ["--version"]).status === 0;
const W = wordSample();
const INCH = { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 };
const LONG = "ZZ AVAILABLE words that most of this Document is made of, To go on for long enough to take more than one line of the page, so that where lines break is seen too. ";
const line = (side: string, size = 4) => "<w:pBdr><w:" + side + ' w:val="single" w:sz="' + size + '" w:space="1" w:color="auto"/></w:pBdr>';
const spaced = (attributes: string) => "<w:spacing " + attributes + "/>";
const ALL = ["top", "left", "bottom", "right", "insideH", "insideV"];
const cell = (content: string, width: number) => '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/></w:tcPr>' + content + "</w:tc>";
const row = (left: string, right: string) => W.row([cell(left, 3000), cell(right, 6026)]);
const table = (sides: readonly string[], rows: string) =>
  '<w:tbl><w:tblPr><w:tblW w:w="9026" w:type="dxa"/><w:tblBorders>' + sides.map((side) => "<w:" + side + ' w:val="single" w:sz="4"/>').join("") + '</w:tblBorders><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="6026"/></w:tblGrid>' + rows + "</w:tbl>";

const BODIES: Record<string, string> = {
  "dates, capitals and blank lines": W.p(W.run("ZZ Dated ") + W.field("custom.signed", "Signed · d MMMM yyyy") + W.run(" by ") + W.field("company.name", "Name · UPPERCASE")) + W.text("") + W.p(W.run("ZZ the words that most of this document is made of, going on for long enough to take more than one line of the page, so that breaking lines is seen too. ", "<w:b/><w:caps/>")) + W.text("ZZ end"),
  "spacing, indents and small text": W.text(LONG, spaced('w:before="240" w:after="200" w:line="276" w:lineRule="auto"')) + W.text(LONG, spaced('w:after="120"') + '<w:ind w:left="720" w:hanging="720"/>') + W.p(W.run(LONG, '<w:sz w:val="16"/>')) + W.text("ZZ end"),
  "lines to sign on": W.text(LONG) + W.text("", spaced('w:before="800"') + line("bottom", 12)) + W.text("ZZ Name") + W.text("ZZ Date", line("top") + '<w:ind w:right="5000"/>') + W.text("ZZ end"),
  "tables without lines and cut at rows that repeat": W.text("ZZ start") + table([], row(W.text("ZZ Name"), W.text(LONG))) + W.text("ZZ between") + table(ALL, row(W.text("ZZ Name"), W.text("ZZ Shares")) + W.repeat("repeat.shareholders", row(W.p(W.field("shareholder.name")), W.text("ZZ held"))) + row(W.text("ZZ Total"), W.text("ZZ all"))) + W.text("ZZ end"),
  "resolutions and officers": W.text("ZZ RESOLVED") + W.control("resolution.items", W.text("[Numbered resolutions]", spaced('w:after="120"'))) + W.repeat("repeat.officers.secretary", W.text("", spaced('w:before="800"') + line("bottom")) + W.p(W.field("officer.name")) + W.text("ZZ Secretary")) + W.text("ZZ end"),
};
const convert = async (bytes: Uint8Array) => {
  let id = 0;
  return convertOakDoc(bytes, () => "s" + ++id);
};

describe("comparing two prints line by line", () => {
  const at = (text: string, y: number, page = 1, x = 25): PdfLine => ({ page, x, end: x + 50, y, text });
  const compare = (word: PdfLine[], made: PdfLine[]) => compareLines({ pages: Math.max(...word.map((one) => one.page)), lines: word }, { pages: Math.max(...made.map((one) => one.page)), lines: made });

  it("counts a line that moved too far, one on another page, one that broke at another word, and one that is in one print only", () => {
    const word = [at("ZZ one", 30), at("ZZ two and", 40), at("three", 50), at("ZZ four", 60), at("ZZ five", 70)];
    expect(compare(word, word)).toEqual({ wordPages: 1, madePages: 1, lines: 5, shiftMm: 0, differ: 0 });
    // Spaces and bullets are written in many ways.
    expect(compare([at("• ZZ one", 30)], [at("ZZone", 31.9)])).toMatchObject({ shiftMm: 1.9, differ: 0 });
    expect(compare(word, [at("ZZ one", 30), at("ZZ two", 40), at("and three", 50), at("ZZ four", 63.4), at("ZZ five", 26, 2)])).toEqual({ wordPages: 1, madePages: 2, lines: 5, shiftMm: 3.4, differ: 4 });
    expect(compare(word, [...word, at("ZZ more", 80)])).toMatchObject({ lines: 6, differ: 1 });
    expect(compare([at("ZZ", 30)], [at("ZZ", 30, 1, 20)])).toMatchObject({ shiftMm: 5, differ: 1 });
  });

  it("says it in numbers only", () => {
    expect(printResultText({ wordPages: 1, madePages: 2, lines: 12, shiftMm: 3.4, differ: 1, sameMargins: false })).toBe("Print: pages 1 in Word and 2 in Oakportal, largest shift 3.4 mm, 1 of 12 lines differs, other page margins");
    expect(printResultText({ problem: "NO_LIBREOFFICE" })).toBe("Print: not compared: LibreOffice is not on this computer");
  });

  describe("when a program is not there", () => {
    const saved = { soffice: process.env.OAK_SOFFICE, chrome: process.env.OAK_CHROME };
    afterEach(() => {
      for (const [name, value] of [["OAK_SOFFICE", saved.soffice], ["OAK_CHROME", saved.chrome]] as const) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    });
    it.runIf(ready)("it says which", async () => {
      const bytes = await printableWord(W.text("ZZ"));
      process.env.OAK_SOFFICE = "/nowhere/zz-soffice";
      expect(await comparePrint(bytes, await convert(bytes), INCH)).toEqual({ problem: "NO_LIBREOFFICE" });
      process.env.OAK_CHROME = "/nowhere/zz-chrome";
      expect(await comparePrint(bytes, await convert(bytes), INCH)).toEqual({ problem: "NO_CHROME" });
    });
  });
});

describe.runIf(ready)("a converted template beside its Word template, both really printed", () => {
  it.each(Object.entries(BODIES))("%s: every line stands where it does in Word", async (_what, body) => {
    const bytes = await printableWord(body);
    const made = await convert(bytes);
    expect(made.notes).toEqual([]);
    const print = await comparePrint(bytes, made, INCH);
    expect(print).toMatchObject({ wordPages: 1, madePages: 1, differ: 0, sameMargins: true });
    expect("shiftMm" in print && print.shiftMm).toBeLessThanOrEqual(0.6);
    // Oakportal's own Word file too, printed by the same program as the template: nothing moves at all.
    const [word, own] = [await readPdfLines((await printSamples(bytes, made)).word!), await readPdfLines(await printOwnWordFile(bytes, made, INCH))];
    expect(compareLines(word, own)).toMatchObject({ wordPages: 1, madePages: 1, differ: 0 });
    expect(compareLines(word, own).shiftMm).toBeLessThanOrEqual(0.1);
  }, 60_000);

  it("sees that something went missing", async () => {
    const bytes = await printableWord(BODIES["lines to sign on"]!);
    const made = await convert(bytes);
    const bare = JSON.parse(JSON.stringify(made.doc), (key, value) => (key === "look" ? undefined : value));
    expect(await comparePrint(bytes, { ...made, doc: bare }, { ...INCH, left: 20 })).toMatchObject({ differ: 3, sameMargins: false });
  }, 60_000);
});
