import { open } from "node:fs/promises";
import { DumpCursor } from "./dump-cursor";
import { readDumpHead } from "./read-dump-head";
import { readDumpTables } from "./read-dump-tables";

/** "table id" of every template and section of the workspace, with when it was changed and deleted. */
export type CopyRows = Map<string, string>;

const MAX_AGE_MINUTES = 30;
const TABLES = ["DocumentTemplate", "TemplatePartial"];

// Reads the copy that has to be made just before a change: a whole pg_dump file of this database, not older than 30 minutes, with the templates and sections in it. That they are as they are
// now is checked under the locks (assertCopyIsNow).
export async function readCopy(path: string, database: string, workspaceId: string): Promise<CopyRows> {
  const file = await open(path, "r").catch(() => {
    throw new Error("The copy cannot be opened.");
  });
  try {
    const { size, mtimeMs } = await file.stat();
    const age = (Date.now() - mtimeMs) / 60_000;
    if (age > MAX_AGE_MINUTES || age < -1) throw new Error("The copy is not from the last " + MAX_AGE_MINUTES + " minutes. Make a new one.");
    const cursor = new DumpCursor(file, size);
    const head = await readDumpHead(cursor);
    if (head.database !== database) throw new Error("The copy is of another database.");
    const tables = await readDumpTables(cursor, head, TABLES);
    const rows: CopyRows = new Map();
    for (const table of TABLES) {
      const all = tables.get(table);
      if (!all) throw new Error("The copy does not hold the templates and sections.");
      for (const row of all) if (row.workspaceId === workspaceId) rows.set(table + " " + row.id, row.updatedAt + "|" + row.deletedAt);
    }
    return rows;
  } finally {
    await file.close();
  }
}
