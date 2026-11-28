import type { PrismaClient } from "@/generated/prisma/client";
import type { TableColumn } from "./restore-types";

// The live columns of the given tables, in table order, from information_schema. A column with a default or that Postgres
// generates can be left out of an insert.
export async function readTableColumns(client: Pick<PrismaClient, "$queryRaw">, tables: string[]): Promise<Map<string, TableColumn[]>> {
  const rows = await client.$queryRaw<{ table_name: string; column_name: string; is_nullable: string; column_default: string | null; is_generated: string }[]>`
    SELECT table_name, column_name, is_nullable, column_default, is_generated FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = ANY(${tables}) ORDER BY table_name, ordinal_position`;
  const out = new Map<string, TableColumn[]>();
  for (const row of rows) {
    const list = out.get(row.table_name) ?? [];
    list.push({ name: row.column_name, nullable: row.is_nullable === "YES", hasDefault: row.column_default !== null || row.is_generated === "ALWAYS" });
    out.set(row.table_name, list);
  }
  return out;
}
