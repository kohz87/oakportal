import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const reportSchema = z.object({
  dryRun: z.boolean(),
  workspaces: z.array(z.object({ id: z.string(), workspaceId: z.string().optional() })),
});

// The workspace ids named by the real (not dry run) Oakcloud import reports the command-line import left in the reports
// folder. A file that is not such a report is skipped. Only ids are read.
export async function readPurgeReportFiles(dir: string): Promise<Set<string>> {
  const ids = new Set<string>();
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return ids;
  }
  for (const name of names.filter((n) => /^oakcloud-import-.*\.json$/.test(n))) {
    try {
      const parsed = reportSchema.safeParse(JSON.parse(await readFile(join(dir, name), "utf8")));
      if (!parsed.success || parsed.data.dryRun) continue;
      for (const w of parsed.data.workspaces) {
        ids.add(w.id);
        if (w.workspaceId) ids.add(w.workspaceId);
      }
    } catch {
      // Not readable JSON: not a report.
    }
  }
  return ids;
}
