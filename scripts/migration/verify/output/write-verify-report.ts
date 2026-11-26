import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { renderVerifyMarkdown } from "./render-verify-markdown";
import type { VerifyReport } from "./report-types";

// Writes scripts/migration/reports/verify-<timestamp>.json and .md. The folder is git-ignored.
export async function writeVerifyReport(dir: string, report: VerifyReport): Promise<{ json: string; md: string }> {
  await mkdir(dir, { recursive: true });
  const stamp = report.generatedAt.replace(/[:.]/g, "-");
  const json = join(dir, "verify-" + stamp + ".json");
  const md = join(dir, "verify-" + stamp + ".md");
  await writeFile(json, JSON.stringify(report, null, 2), "utf8");
  await writeFile(md, renderVerifyMarkdown(report), "utf8");
  return { json, md };
}
