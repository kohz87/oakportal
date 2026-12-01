import { db } from "@/lib/db/client";
import { findImportRecord } from "../record/find-import-record";
import { updateImportRecord } from "../record/update-import-record";
import { TEMPLATE_FILES_NOTE_PREFIX } from "./template-files-note";

// Shows a restore line on the import's card (and any extra lines) in place of the earlier one (the running line, or an earlier restore's). Other notes stay.
export async function recordTemplateFilesNote(importId: string, note: string, ...more: string[]): Promise<void> {
  const row = await findImportRecord(importId);
  if (row === null) return;
  const kept = row.runNotes.filter((line) => !line.startsWith(TEMPLATE_FILES_NOTE_PREFIX));
  await updateImportRecord(db, importId, { runNotes: [...kept, note, ...more] });
}
