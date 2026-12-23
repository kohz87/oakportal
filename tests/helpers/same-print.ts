import { COMPARISON_VERSION } from "@/lib/templates/oak-doc/to-tiptap/comparison-version";
import type { PrintCase, PrintResult } from "@/lib/templates/oak-doc/to-tiptap/print-comparison-schema";

// What a comparison says of two prints that are the same, or that differ in what is given.
export function samePrint(other: Partial<PrintCase> = {}): PrintResult {
  return { cases: [{ answers: "everything filled", wordPages: 1, madePages: 1, lines: 2, shiftMm: 0, differ: 0, drawn: 0, where: [], starts: [], ...other }], comparison: COMPARISON_VERSION };
}
