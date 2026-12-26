import type { DumpCursor } from "./dump-cursor";

export type DumpHead = { database: string; compressed: boolean; /** What has data in the file, by its number there; copy is its COPY line. */ data: Map<number, { kind: string; table: string; copy: string }> };

const NOT_A_COPY = "This file is not a copy made with pg_dump --format=custom.";

// The front of a pg_dump file in custom format, as PostgreSQL 12 to 18 write it: the database it is of, and the list of what is in it.
export async function readDumpHead(cursor: DumpCursor): Promise<DumpHead> {
  if (cursor.size < 11 || (await cursor.bytes(5)).toString("latin1") !== "PGDMP") throw new Error(NOT_A_COPY);
  const [major, minor] = [await cursor.byte(), await cursor.byte()];
  await cursor.byte();
  cursor.intSize = await cursor.byte();
  const offsetSize = await cursor.byte();
  if ((await cursor.byte()) !== 1 || cursor.intSize > 6) throw new Error(NOT_A_COPY);
  if (major !== 1 || minor < 14 || minor > 16) throw new Error("This copy was made by a version of pg_dump this script cannot read.");
  const packing = minor >= 15 ? await cursor.byte() : (await cursor.int()) === 0 ? 0 : 1;
  if (packing > 1) throw new Error("This copy is packed in a way this script cannot read. Make it without --compress.");
  for (let i = 0; i < 7; i++) await cursor.int();
  const database = (await cursor.text()) ?? "";
  await cursor.text();
  await cursor.text();
  const data: DumpHead["data"] = new Map();
  const count = await cursor.int();
  for (let i = 0; i < count; i++) {
    const id = await cursor.int();
    const hasData = (await cursor.int()) !== 0;
    await cursor.text();
    await cursor.text();
    const table = (await cursor.text()) ?? "";
    const kind = (await cursor.text()) ?? "";
    await cursor.int();
    await cursor.text();
    await cursor.text();
    const copy = (await cursor.text()) ?? "";
    for (let skipped = 0; skipped < 3; skipped++) await cursor.text();
    if (minor >= 16) await cursor.int();
    await cursor.text();
    await cursor.text();
    while ((await cursor.text()) !== null);
    await cursor.bytes(1 + offsetSize);
    if (hasData) data.set(id, { kind, table, copy });
  }
  return { database, compressed: packing === 1, data };
}
