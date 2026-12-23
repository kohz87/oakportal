import { countNoun } from "../../../src/lib/labels/count-noun";
import type { PrintResult } from "./convert-report-types";

const PROBLEMS = {
  NO_LIBREOFFICE: "not compared: LibreOffice is not on this computer",
  NO_CHROME: "not compared: Chrome is not on this computer",
  NOT_PRINTED: "not compared: one of the two could not be printed",
} as const;

// How the two prints compare, in one line.
export function printResultText(print: PrintResult): string {
  if ("problem" in print) return "Print: " + PROBLEMS[print.problem];
  return "Print: pages " + print.wordPages + " in Word and " + print.madePages + " in Oakportal, largest shift " + print.shiftMm + " mm, " + print.differ + " of " + countNoun(print.lines, "line") + " " + (print.differ === 1 ? "differs" : "differ") + (print.sameMargins ? "" : ", other page margins");
}
