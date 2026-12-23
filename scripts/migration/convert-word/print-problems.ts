import { COMPARISON_VERSION } from "../../../src/lib/templates/oak-doc/to-tiptap/comparison-version";
import { isSamePrint } from "../../../src/lib/templates/oak-doc/to-tiptap/is-same-print";
import type { PrintResult } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";

// Why what is kept of a print comparison does not show that a version prints as its Word template does, as codes; none when it does. Only this very comparison is believed, not an earlier or later one.
export function printProblems(print: PrintResult | undefined): string[] {
  if (!print || !("cases" in print)) return ["PRINT_NOT_COMPARED"];
  if (print.comparison !== COMPARISON_VERSION) return ["COMPARED_BY_OTHER_VERSION"];
  return [...(isSamePrint(print) ? [] : ["PRINT_DIFFERS"]), ...((print.unprinted ?? 0) > 0 ? ["CONDITION_NOT_PRINTED"] : []), ...(print.oneRefused ? ["ONE_REFUSED"] : [])];
}
