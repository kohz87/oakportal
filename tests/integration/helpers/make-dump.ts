import { deflateSync } from "node:zlib";
import { db } from "@/lib/db/client";

export type DumpOptions = { database: string; minor?: 14 | 15 | 16; packed?: boolean; /** Leaves the data of these tables out. */ without?: string[]; /** Has the data of these only, as pg_dump -t gives. */ only?: string[] };

// A copy of the test database's templates and sections as pg_dump --format=custom writes it (checked against the real one by hand), with a large object and every other table, empty, around them.
export async function makeDump({ database, minor = 16, packed = true, without = [], only }: DumpOptions): Promise<Buffer> {
  const int = (value: number) => {
    const out = Buffer.alloc(5);
    out[0] = value < 0 ? 1 : 0;
    out.writeUInt32LE(Math.abs(value), 1);
    return out;
  };
  const text = (value: string | null) => (value === null ? int(-1) : Buffer.concat([int(Buffer.byteLength(value)), Buffer.from(value)]));
  const all = await db.$queryRaw<{ name: string }[]>`SELECT "tablename"::text AS "name" FROM pg_tables WHERE "schemaname" = 'public' ORDER BY 1`;
  const names = all.map(({ name }) => name).filter((name) => !without.includes(name) && (!only || only.includes(name)));
  const tables = await Promise.all(
    names.map(async (name) => {
      const rows = !["DocumentTemplate", "TemplatePartial"].includes(name) ? [] : await db.$queryRawUnsafe<{ id: string; workspaceId: string; at: string; gone: string | null }[]>(`SELECT "id", "workspaceId", "updatedAt"::text AS "at", "deletedAt"::text AS "gone" FROM "${name}"`);
      return { name, lines: rows.map((row) => [row.id, row.workspaceId, "ZZ words\\nand\\tmore", row.at, row.gone ?? "\\N"].join("\t") + "\n").join("") + "\\.\n\n\n" };
    }),
  );
  const entry = (id: number, kind: string, name: string, copy: string | null, data: boolean) =>
    Buffer.concat([
      int(id), int(data ? 1 : 0), text("0"), text("0"), text(name), text(kind), int(3), text(""), text(""), text(copy), text("public"), text(null), text(null),
      ...(minor >= 16 ? [int(0)] : []),
      text("zz"), text("false"), text("1"), text(null), Buffer.from([data ? 2 : 3]), Buffer.alloc(8),
    ]);
  const pack = (value: string) => (packed ? deflateSync(value) : Buffer.from(value));
  const chunks = (data: Buffer) => {
    const half = Math.ceil(data.length / 2);
    return [data.subarray(0, half), data.subarray(half)].flatMap((part) => (part.length > 0 ? [int(part.length), part] : []));
  };
  return Buffer.concat([
    Buffer.from("PGDMP"), Buffer.from([1, minor, 0, 4, 8, 1]), minor >= 15 ? Buffer.from([packed ? 1 : 0]) : int(packed ? -1 : 0),
    ...[0, 0, 12, 26, 11, 126, 0].map(int), text(database), text("16.4"), text("16.4"),
    int(tables.length + 2),
    entry(1, "TABLE", "DocumentTemplate", null, false),
    ...tables.map(({ name }, index) => entry(index + 2, "TABLE DATA", name, `COPY public."${name}" (id, "workspaceId", name, "updatedAt", "deletedAt") FROM stdin;\n`, true)),
    entry(names.length + 2, "BLOBS", "BLOBS", null, true),
    ...tables.flatMap(({ lines }, index) => [Buffer.from([1]), int(index + 2), ...chunks(pack(lines)), int(0)]),
    Buffer.from([3]), int(names.length + 2), int(16_400), ...chunks(pack("ZZ")), int(0), int(0),
  ]);
}
