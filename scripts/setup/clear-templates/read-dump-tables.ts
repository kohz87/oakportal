import { inflateSync } from "node:zlib";
import type { DumpCursor } from "./dump-cursor";
import type { DumpHead } from "./read-dump-head";

const DATA = 1;
const LARGE_OBJECTS = 3;

// The rows of these tables as the copy holds them, each as its values by column name (null for none; text as COPY writes it). Goes through the whole file, so that one that was cut short,
// or lacks the data of anything in its own list, is refused.
export async function readDumpTables(cursor: DumpCursor, head: DumpHead, tables: readonly string[]): Promise<Map<string, Record<string, string | null>[]>> {
  const found = new Map<string, Record<string, string | null>[]>();
  const left = new Set(head.data.keys());
  while (cursor.at < cursor.size) {
    const block = await cursor.byte();
    const id = await cursor.int();
    if ((block !== DATA && block !== LARGE_OBJECTS) || !left.delete(id)) throw new Error("The copy is damaged.");
    const entry = head.data.get(id)!;
    const wanted = block === DATA && entry.kind === "TABLE DATA" && tables.includes(entry.table);
    const chunks: Buffer[] = [];
    // Large objects come one after another, each after its own number, until a nought.
    while (block === DATA || (await cursor.int()) !== 0) {
      for (let length = await cursor.int(); length !== 0; length = await cursor.int()) {
        if (wanted) chunks.push(Buffer.from(await cursor.bytes(length)));
        else cursor.skip(length);
      }
      if (block === DATA) break;
    }
    if (!wanted) continue;
    const text = (head.compressed ? inflateSync(Buffer.concat(chunks)) : Buffer.concat(chunks)).toString("utf8");
    const columns = (/\((.*)\) FROM stdin/.exec(entry.copy)?.[1] ?? "").split(", ").map((name) => name.replace(/^"|"$/g, ""));
    const lines = text.split("\n").filter((line) => line !== "" && line !== "\\.");
    found.set(entry.table, lines.map((line) => Object.fromEntries(line.split("\t").map((value, index) => [columns[index]!, value === "\\N" ? null : value]))));
  }
  if (left.size > 0) throw new Error("The copy is not whole.");
  return found;
}
