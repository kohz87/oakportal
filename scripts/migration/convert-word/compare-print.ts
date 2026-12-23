import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import type { PrintCase, PrintResult } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { compareLines } from "./compare-lines";
import { linePlaces } from "./line-places";
import { printSamples, type PrintedSample } from "./print-samples";
import { readPdfLines } from "./read-pdf-lines";

// Prints the Word template and the converted one from the same made-up answers and compares where each line stands and how it looks. Counts, lengths and fixed words only, never the text.
// A program that is missing or fails is said in a code and stops nothing.
export async function comparePrint(bytes: Uint8Array, converted: ConvertedOakDoc): Promise<PrintResult> {
  let printed: PrintedSample[];
  try {
    printed = await printSamples(bytes, converted);
  } catch (err) {
    // Its message could quote the template, so it is not passed on.
    return { problem: err instanceof Error && err.message.startsWith("Chrome was not found") ? "NO_CHROME" : "NOT_PRINTED" };
  }
  if (printed.some(({ word }) => !word)) return { problem: "NO_LIBREOFFICE" };
  const cases: PrintCase[] = [];
  try {
    for (const { answers, word, made, html } of printed) cases.push({ answers, ...compareLines(await readPdfLines(word!), await readPdfLines(made), linePlaces(html)) });
  } catch {
    return { problem: "NOT_READ" };
  }
  return { cases };
}
