import type { PrismaClient } from "@/generated/prisma/client";

export interface TargetColumn {
  name: string;
  dataType: string;
  udtName: string;
  nullable: boolean;
  hasDefault: boolean;
}

interface ColumnRow {
  column_name: string;
  data_type: string;
  udt_name: string;
  is_nullable: string;
  column_default: string | null;
}

// Column facts for one Oakportal table, read from the database so the importer follows the live schema.
export async function loadTargetColumns(db: PrismaClient, table: string): Promise<Map<string, TargetColumn>> {
  const rows = await db.$queryRaw<ColumnRow[]>`
    SELECT column_name, data_type, udt_name, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${table}`;
  return new Map(
    rows.map((r) => [
      r.column_name,
      {
        name: r.column_name,
        dataType: r.data_type,
        udtName: r.udt_name,
        nullable: r.is_nullable === "YES",
        hasDefault: r.column_default !== null,
      },
    ]),
  );
}
