import { readFile } from "node:fs/promises";
import { convertReportText } from "./convert-report-text";
import type { ReportLine } from "./convert-report-types";
import { openReportFile } from "./open-report-file";
import { CONVERT_USAGE, parseConvertArgs } from "./parse-convert-args";
import { readSwitchReport } from "./read-switch-report";
import { reportEntryText } from "./report-entry-text";
import { runConvertStep } from "./run-convert-step";
import { staffCtx } from "./staff-ctx";

// One call of the script with its arguments: reads and opens every file first, runs the step, and says each template as it is done. Returns the
// exit code: 1 when a template failed.
export async function runConvertCommand(argv: readonly string[], print: (text: string) => void): Promise<number> {
  if (argv.includes("--help")) {
    print(CONVERT_USAGE);
    return 0;
  }
  const { workspaceId, user, step, out, approved, again, comparePrint, undo: undoFile } = parseConvertArgs(argv);
  const undo = undoFile ? readSwitchReport(await readFile(undoFile, "utf8"), workspaceId) : [];
  const ctx = await staffCtx(workspaceId, user);
  const file = out ? await openReportFile(out) : null;
  try {
    let done = 0;
    let templates = 0;
    const write = async (line: ReportLine) => {
      await file?.write(line);
      if (line.line === "run") templates = line.templates;
      if (line.line === "template") print(reportEntryText(line, ++done + " of " + templates));
    };
    const report = await runConvertStep(ctx, step, { approved, again, comparePrint, undo, write });
    print("\n" + convertReportText(report));
    return report.entries.some((entry) => entry.outcome === "FAILED") ? 1 : 0;
  } finally {
    await file?.close();
  }
}
