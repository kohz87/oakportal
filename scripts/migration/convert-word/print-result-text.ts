import { countNoun } from "../../../src/lib/labels/count-noun";
import { isSamePrint } from "../../../src/lib/templates/oak-doc/to-tiptap/is-same-print";
import type { PrintResult } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";

const PROBLEMS = {
  NO_LIBREOFFICE: "not compared: LibreOffice is not on this computer",
  NO_CHROME: "not compared: Chrome is not on this computer",
  NOT_PRINTED: "not compared: one of the two could not be printed",
  NOT_READ: "not compared: one of the two prints could not be read",
} as const;

// How the two prints compare: one line for each set of answers, and under one that differs what kinds of line do, in which way, and where a shift began.
export function printResultText(print: PrintResult): string[] {
  if ("problem" in print) return ["Print: " + PROBLEMS[print.problem]];
  const unprinted = print.unprinted ?? 0;
  return [...print.cases.flatMap((one) => [
    "Print, " + one.answers + ": pages " + one.wordPages + " in Word and " + one.madePages + " in Oakportal, largest shift " + one.shiftMm + " mm, " + one.differ + " of " + countNoun(one.lines, "line") + " " + (one.differ === 1 ? "differs" : "differ") +
      (one.drawn > 0 ? ", " + countNoun(one.drawn, "drawn line") + " not as in Word" : ""),
    ...(isSamePrint({ cases: [one] }) ? [] : [
      ...one.where.map(({ kind, how, count }) => "  " + count + " in: " + kind + ", " + how),
      ...(one.strokes ?? []).map(({ kind, how, count }) => "  " + count + " drawn: " + kind + ", " + how),
      ...one.starts.map(({ kind, count, mm }) => "  shift starts at: " + kind + ", " + countNoun(count, "time") + ", up to " + mm + " mm"),
    ]),
  ]), ...(unprinted > 0 ? ["Print: " + countNoun(unprinted, "conditional part") + " printed in none of these cases"] : []), ...(print.oneRefused ? ["Print: only one of the two refuses a person whose details are not known"] : [])];
}
