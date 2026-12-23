import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isSamePrint } from "@/lib/templates/oak-doc/to-tiptap/is-same-print";
import { compareLines, SHIFT_TOLERANCE_MM } from "../../scripts/migration/convert-word/compare-lines";
import { linePlaces } from "../../scripts/migration/convert-word/line-places";
import { printSamples } from "../../scripts/migration/convert-word/print-samples";
import { readPdfLines } from "../../scripts/migration/convert-word/read-pdf-lines";
import { versionProblems } from "../../scripts/migration/convert-word/version-problems";
import { anyWordFile, wordFileOf } from "../helpers/any-word-file";
import { canPrintBoth } from "../helpers/can-print-both";
import { convertSample } from "../helpers/convert-sample";
import { printableWord } from "../helpers/printable-word";
import { textsOfPdf, type TextStart } from "../helpers/texts-of-pdf";

const isNear = (one: TextStart, other: TextStart) => one.page === other.page && Math.abs(one.leftMm - other.leftMm) <= SHIFT_TOLERANCE_MM + 0.1 && Math.abs(one.baseMm - other.baseMm) <= SHIFT_TOLERANCE_MM + 0.1;

describe.runIf(canPrintBoth())("any mix of margins, tabs, indents, lists, styles and tables that repeat", () => {
  it("is held by a note or by the print comparison, or every line really begins where Word has it", async () => {
    await fc.assert(fc.asyncProperty(anyWordFile, async (file) => {
      const { body, ...rest } = wordFileOf(file);
      const bytes = await printableWord(body, rest);
      const made = await convertSample(bytes);
      const { codes } = versionProblems({ fields: made.fields, sections: 1, notes: made.notes, words: { ran: true, same: true, places: [], untested: 0 } } as never);
      // What is held for a note is not switched, however it prints.
      if (codes.length > 0) return;
      for (const { answers, word, made: ours, html } of (await printSamples(bytes, made)).printed) {
        const one = compareLines(await readPdfLines(word!), await readPdfLines(ours), linePlaces(html));
        if (!isSamePrint({ cases: [{ answers, ...one }] })) continue;
        const [then, now] = [await textsOfPdf(word!), await textsOfPdf(ours)];
        expect(now.words).toEqual(then.words);
        expect(then.lines.filter((line) => !now.texts.some((text) => isNear(line, text)))).toEqual([]);
        expect(now.lines.filter((line) => !then.texts.some((text) => isNear(line, text)))).toEqual([]);
      }
    }), { numRuns: 25 });
  }, 120_000);
});
