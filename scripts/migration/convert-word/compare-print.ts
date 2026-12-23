import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import type { PageMargins } from "../../../src/lib/templates/template-page-css";
import { compareLines } from "./compare-lines";
import type { PrintResult } from "./convert-report-types";
import { printSamples } from "./print-samples";
import { readPdfLines } from "./read-pdf-lines";

// Prints the Word template and the converted one from the same made-up answers and compares where each line of text stands. Counts and lengths only, never the text.
// A program that is missing or fails is said in a code and stops nothing.
export async function comparePrint(bytes: Uint8Array, converted: ConvertedOakDoc, portal: PageMargins): Promise<PrintResult> {
  let printed: Awaited<ReturnType<typeof printSamples>>;
  try {
    printed = await printSamples(bytes, converted);
  } catch (err) {
    // Its message could quote the template, so it is not passed on.
    return { problem: err instanceof Error && err.message.startsWith("Chrome was not found") ? "NO_CHROME" : "NOT_PRINTED" };
  }
  if (!printed.word) return { problem: "NO_LIBREOFFICE" };
  const [word, made] = await Promise.all([readPdfLines(printed.word), readPdfLines(printed.made)]);
  const { margins } = printed;
  return { ...compareLines(word, made), sameMargins: (["top", "right", "bottom", "left"] as const).every((side) => Math.abs(margins[side] - portal[side]) <= 1) };
}
