import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MigrationReport } from "./build-report";
import { renderMarkdown } from "./render-markdown";

// Writes scripts/migration/reports/<timestamp>.json and .md. The folder is git-ignored.
export async function writeReport(dir: string, report: MigrationReport): Promise<{ json: string; md: string }> {
  await mkdir(dir, { recursive: true });
  const stamp = report.generatedAt.replace(/[:.]/g, "-");
  const json = join(dir, stamp + ".json");
  const md = join(dir, stamp + ".md");
  await writeFile(json, JSON.stringify(report, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v), 2), "utf8");
  await writeFile(md, renderMarkdown(report), "utf8");
  return { json, md };
}
