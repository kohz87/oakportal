import { describe, expect, it } from "vitest";
import { compareLines } from "../../scripts/migration/convert-word/compare-lines";
import { linePlaces } from "../../scripts/migration/convert-word/line-places";
import { printResultText } from "../../scripts/migration/convert-word/print-result-text";
import { printSamples } from "../../scripts/migration/convert-word/print-samples";
import { readPdfLines } from "../../scripts/migration/convert-word/read-pdf-lines";
import { canPrintBoth } from "../helpers/can-print-both";
import { convertSample } from "../helpers/convert-sample";
import { printOwnWordFile } from "../helpers/print-own-word-file";
import { printableWord } from "../helpers/printable-word";
import { wordSample } from "../helpers/word-sample";

const W = wordSample();
const END = W.text("ZZ end");
const spaced = (before: number, after: number) => '<w:spacing w:before="' + before + '" w:after="' + after + '"/>';
const cell = (width: number, content: string) => '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/></w:tcPr>' + content + "</w:tc>";
const LINES = "<w:tblBorders>" + ["top", "left", "bottom", "right", "insideH", "insideV"].map((side) => "<w:" + side + ' w:val="single" w:sz="4"/>').join("") + "</w:tblBorders>";
const table = (grid: number[], rows: string, more = LINES) =>
  '<w:tbl><w:tblPr><w:tblW w:w="' + grid.reduce((sum, one) => sum + one, 0) + '" w:type="dxa"/>' + more + "</w:tblPr><w:tblGrid>" + grid.map((one) => '<w:gridCol w:w="' + one + '"/>').join("") + "</w:tblGrid>" + rows + "</w:tbl>";
const fee = (name: string) => W.field("agreement.feeTable." + name);
const sign = (tag: string, content: string) => W.control("oakdoc.signature.v1." + tag, content);

// The parts of an engagement letter that Oakportal fills in by itself: each with the notes that say what is another kind of thing now.
const BODIES: Readonly<Record<string, { body: string; notes: string[] }>> = {
  "a fee table with a place and width of its own": {
    body:
      W.text("ZZ Fees") +
      W.control("agreement.feeTable", table([5200, 1700], W.row([cell(5200, W.text("ZZ Work", spaced(60, 60))), cell(1700, W.text("ZZ Fee", '<w:jc w:val="right"/>'))]) + W.control("agreement.feeTable.company", W.row([cell(5200, W.p(fee("companyName"))), cell(1700, W.text(""))]) + W.control("agreement.feeTable.sowRow", W.row([cell(5200, W.p(fee("sowName"), '<w:ind w:left="300"/>')), cell(1700, W.p(fee("sowAmount"), '<w:jc w:val="right"/>'))]))), '<w:tblInd w:w="700" w:type="dxa"/>' + LINES)) +
      END,
    notes: [],
  },
  "the scope of work in the letters of its place": {
    body: W.text("ZZ Scope") + W.control("agreement.serviceSections", W.p(W.run("[Services]", '<w:b w:val="0"/><w:sz w:val="18"/>'), spaced(60, 140) + '<w:ind w:left="400"/><w:jc w:val="both"/>')) + END,
    notes: ["service-wording"],
  },
  "a line to sign on after blank lines": {
    body: W.text("ZZ For the firm") + W.text("").repeat(3) + sign("provider", W.text("________________________", spaced(0, 60))) + W.text("ZZ Partner") + END,
    notes: ["signature-block"],
  },
  "room to sign in a row of a table": {
    body: table([3000, 6026], W.row([cell(3000, W.text("ZZ Specimen")), cell(6026, sign("authorised-representative-specimen", W.text("")))], '<w:trHeight w:val="1200"/>')) + END,
    notes: ["signature-block"],
  },
};

// The real Chrome and LibreOffice: skipped where one of them is not installed.
describe.runIf(canPrintBoth())("the parts of an engagement letter beside the Word template, both really printed", () => {
  it.each(Object.entries(BODIES))("%s: every line stands and looks as in Word", async (_what, { body, notes }) => {
    const bytes = await printableWord(body);
    const made = await convertSample(bytes);
    const found: string[] = [];
    for (const sample of (await printSamples(bytes, made)).printed) {
      const word = await readPdfLines(sample.word!);
      for (const [name, print] of [["PDF", await readPdfLines(sample.made)], ["Word file", await readPdfLines(await printOwnWordFile(sample.html, made.pageSize))]] as const) {
        const one = compareLines(word, print, linePlaces(sample.html));
        if (one.wordPages !== one.madePages || one.differ > 0 || one.drawn > 0 || one.shiftMm > 1) found.push(name + ": " + printResultText({ cases: [{ answers: sample.answers, ...one }] }).join("\n"));
      }
    }
    expect([made.notes.map(({ code }) => code), found]).toEqual([notes, []]);
  }, 120_000);
});
