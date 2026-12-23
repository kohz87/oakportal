import { open, rm } from "node:fs/promises";
import type { ReportLine } from "./convert-report-types";

// The file a run writes its report to, one JSON line at a time, each on disk before the run goes on. Opened before anything changes, so a path that can't be written
// stops the run first; and only as a new file, because an earlier report may be the only way to undo that run. A file nothing was written to is taken away again.
export async function openReportFile(path: string): Promise<{ write: (line: ReportLine) => Promise<void>; close: () => Promise<void> }> {
  const file = await open(path, "wx", 0o600).catch((err: NodeJS.ErrnoException) => {
    throw new Error(err.code === "EEXIST" ? "There is a file at the --out path already. Choose another name: an earlier report is needed to undo its run." : "The --out file can't be written (" + (err.code ?? "unknown reason") + "). Nothing was changed.");
  });
  let lines = 0;
  return {
    write: async (line) => {
      await file.appendFile(JSON.stringify(line) + "\n", "utf8");
      await file.sync();
      lines += 1;
    },
    close: async () => {
      await file.close();
      if (lines === 0) await rm(path, { force: true });
    },
  };
}
