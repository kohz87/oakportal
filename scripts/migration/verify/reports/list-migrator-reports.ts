import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { ReportEntry, SavedReport } from "../types";

// Migrator report names are ISO timestamps. verify-* files do not match, so they are never read.
const REPORT_NAME = /^\d{4}-\d{2}-\d{2}T[\d-]+Z\.json$/;

// The migrator's JSON reports in the reports folder, newest first. A missing folder gives an empty list.
export async function listMigratorReports(dir: string): Promise<ReportEntry[]> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const newestFirst = names.filter((name) => REPORT_NAME.test(name)).sort().reverse();
  const entries: ReportEntry[] = [];
  for (const name of newestFirst) {
    const file = join(dir, name);
    entries.push({ file, report: JSON.parse(await readFile(file, "utf8")) as SavedReport });
  }
  return entries;
}
