import { countNoun } from "../../../src/lib/labels/count-noun";
import type { ConvertReport } from "./convert-report-types";

const OUTCOMES = {
  CONVERTED: "converted now (turned off)",
  SWITCHED: "switched now",
  REMOVED: "moved to the recycle bin now",
  SWITCHED_BACK: "back on their Word template now",
  ON_WORD: "on their Word template already",
  FAILED: "failed",
  TO_CONVERT: "without an Oakportal version",
  TO_SWITCH: "with a version that is ready to switch",
  HELD: "with a version a person has to look at",
  REPLACED: "replaced by their Oakportal version",
} as const;

// The summary at the end of a run: how many Word templates stand where, and how many have each code. No names, ids or wording.
export function convertReportText({ step, entries }: ConvertReport): string {
  const count = (names: readonly string[]) => {
    const found = new Map<string, number>();
    for (const name of names) found.set(name, (found.get(name) ?? 0) + 1);
    return [...found].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, times]) => "  " + times + "  " + name);
  };
  const outcomes = Object.entries(OUTCOMES).flatMap(([outcome, words]) => {
    const those = entries.filter((entry) => entry.outcome === outcome);
    return those.length === 0 ? [] : ["", those.length + " " + words, ...count(those.flatMap((entry) => [...entry.codes, ...entry.warnings.map((code) => "note " + code)]))];
  });
  const notes = count(entries.flatMap((entry) => entry.notes));
  const margins = entries.filter(({ print }) => print && "sameMargins" in print && !print.sameMargins).length;
  const differing = margins > 0 ? ["", countNoun(margins, "template") + " " + (margins === 1 ? "has" : "have") + " other page margins in Word than Oakportal prints with, so there the lines break elsewhere than measured here."] : [];
  return [step + ": " + entries.length + " Word templates", ...outcomes, ...(notes.length > 0 ? ["", "Templates with each kind of note:", ...notes] : []), ...differing].join("\n");
}
