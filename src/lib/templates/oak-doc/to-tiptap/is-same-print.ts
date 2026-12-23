import type { PrintResult } from "./print-comparison-schema";

// Whether the two prints were compared and are the same in every case that was tried.
export function isSamePrint(print: PrintResult | undefined): boolean {
  return print !== undefined && "cases" in print && print.cases.every((one) => one.wordPages === one.madePages && one.differ === 0 && one.drawn === 0);
}
