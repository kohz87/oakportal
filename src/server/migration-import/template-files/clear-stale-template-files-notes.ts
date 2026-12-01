import { db } from "@/lib/db/client";
import { TEMPLATE_FILES_INTERRUPTED_NOTE, TEMPLATE_FILES_RUNNING_NOTE } from "./template-files-note";

// Only called while this process holds the install lock, so no restore can still be running. A "restore is running" line left by a
// crash is replaced with a plain "interrupted" line, so the card stops showing a run that is not there.
export async function clearStaleTemplateFilesNotes(): Promise<number> {
  const rows = await db.oakcloudImport.findMany({ where: { runNotes: { has: TEMPLATE_FILES_RUNNING_NOTE } }, select: { id: true, runNotes: true } });
  for (const row of rows) {
    const runNotes = row.runNotes.map((line) => (line === TEMPLATE_FILES_RUNNING_NOTE ? TEMPLATE_FILES_INTERRUPTED_NOTE : line));
    await db.oakcloudImport.update({ where: { id: row.id }, data: { runNotes } });
  }
  return rows.length;
}
