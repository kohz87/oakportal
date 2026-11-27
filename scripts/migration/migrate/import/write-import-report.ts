import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { OakcloudImportReport } from "../report/oakcloud-import-report";

// Writes scripts/migration/reports/oakcloud-import-<timestamp>.json. The folder is git-ignored. Returns the path.
export async function writeImportReport(dir: string, report: OakcloudImportReport): Promise<string> {
  await mkdir(dir, { recursive: true });
  const path = join(dir, "oakcloud-import-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
  await writeFile(path, JSON.stringify(report, null, 2), "utf8");
  return path;
}
