import type { PrintComparison } from "./compare-lines";

// The one thing a run does; "dry-run" changes nothing.
export type ConvertStep = "dry-run" | "apply" | "switch" | "remove" | "undo";

// Where a Word template stands. TO_CONVERT: no Oakportal version of its Word file. TO_SWITCH: a version that prints the same and misses
// nothing. HELD: something a person has to look at first. REPLACED: its version is on in its place.
export type WordTemplateStage = "TO_CONVERT" | "TO_SWITCH" | "HELD" | "REPLACED";

// How the print of a converted template compares with that of its Word template (compare-print.ts), or why nobody knows. sameMargins: Oakportal prints this workspace's templates with
// the margins the Word file has, to a millimetre; the comparison itself gives both the Word file's.
export type PrintResult = (PrintComparison & { sameMargins: boolean }) | { problem: "NO_LIBREOFFICE" | "NO_CHROME" | "NOT_PRINTED" };

export type ConvertEntry = {
  wordTemplateId: string;
  madeTemplateId: string | null;
  // Where it stands, or what this run did with it. ON_WORD: an undo found the Word template on already.
  outcome: WordTemplateStage | "CONVERTED" | "SWITCHED" | "REMOVED" | "SWITCHED_BACK" | "ON_WORD" | "FAILED";
  // Why it can't take its next step, or why it failed. On one that was switched: what a person approved.
  codes: string[];
  // What converting found, as "part code" ("changed date-format"); no wording.
  notes: string[];
  // How the version prints differently, in plain words and without any wording of the template.
  differs: string[];
  // What to know that stops nothing: WIZARD_DRAFT, RUN_STARTED_MEANWHILE.
  warnings: string[];
  // Only with --compare-print.
  print?: PrintResult;
};

// Written before a switch starts, so that a run that is cut off between the switch and its line can still be undone. madeVersion is the version
// number before the switch, which adds one.
export type SwitchingLine = { line: "switching"; wordTemplateId: string; madeTemplateId: string; madeVersion: number };

// One line of the report file, in the order they are written.
export type ReportLine =
  | { line: "run"; workspaceId: string; step: ConvertStep; at: string; templates: number }
  | SwitchingLine
  | ({ line: "template" } & ConvertEntry)
  | { line: "end"; templates: number };

// Ids, counts, codes and fixed words only: no names and no wording.
export type ConvertReport = { workspaceId: string; step: ConvertStep; entries: ConvertEntry[] };
