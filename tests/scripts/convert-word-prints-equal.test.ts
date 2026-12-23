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
import { wordPrintBodies } from "../helpers/word-print-bodies";
import { wordPrintShapes } from "../helpers/word-print-shapes";
import { wordSample } from "../helpers/word-sample";

// The real Chrome and LibreOffice: skipped where one of them is not installed.
describe.runIf(canPrintBoth())("a converted template beside its Word template, both really printed", () => {
  it.concurrent.each(Object.entries({ ...wordPrintBodies(), ...wordPrintShapes() }))("%s: every line stands and looks as in Word, whoever fills it in", async (_what, { body, ...parts }) => {
    const bytes = await printableWord(body, parts);
    const made = await convertSample(bytes);
    const found: string[] = [];
    for (const sample of (await printSamples(bytes, made)).printed) {
      const [word, ours, own] = [await readPdfLines(sample.word!), await readPdfLines(sample.made), await readPdfLines(await printOwnWordFile(sample.html, made.pageSize))];
      for (const [name, print, most] of [["PDF", ours, 1], ["Word file", own, 0.15]] as const) {
        const one = compareLines(word, print, linePlaces(sample.html));
        if (one.wordPages !== one.madePages || one.differ > 0 || one.drawn > 0 || one.shiftMm > most) found.push(name + ": " + printResultText({ cases: [{ answers: sample.answers, ...one }] }).join("\n"));
      }
    }
    expect([made.notes, found]).toEqual([[], []]);
  }, 120_000);

  it("sees that something went missing", async () => {
    const W = wordSample();
    const bytes = await printableWord(W.text("ZZ start") + W.text("", '<w:spacing w:before="800"/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="1"/></w:pBdr>') + W.text("ZZ Name") + W.text("ZZ end"));
    const made = await convertSample(bytes);
    const bare = JSON.parse(JSON.stringify(made.doc), (key, value) => (key === "look" ? undefined : value));
    const [sample] = (await printSamples(bytes, { ...made, doc: bare }, "everything filled")).printed;
    const one = compareLines(await readPdfLines(sample!.word!), await readPdfLines(sample!.made));
    expect([one.differ, one.drawn]).toEqual([2, 1]);
  }, 60_000);
});
