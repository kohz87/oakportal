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
  // The two are printed without it, and it is the workspace's, not the template's.
  const letterhead = entries.some((entry) => entry.print) ? ["", "The prints were compared without the letterhead. One that is taller than the page margin of a template moves its text down, so its pages may then end elsewhere than in Word."] : [];
  return [step + ": " + entries.length + " Word templates", ...outcomes, ...(notes.length > 0 ? ["", "Templates with each kind of note:", ...notes] : []), ...letterhead].join("\n");
}
