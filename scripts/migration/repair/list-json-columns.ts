import type { PrismaClient } from "@/generated/prisma/client";
import { scopeModels } from "../migrate/modules/scope-models";

export interface JsonColumn {
  table: string;
  column: string;
  type: "json" | "jsonb";
}

// The JSON columns of the tables the migration copies that carry a workspaceId and an id. Read from the live schema.
export async function listJsonColumns(db: PrismaClient): Promise<JsonColumn[]> {
  const models = scopeModels();
  const rows = await db.$queryRaw<Array<{ table_name: string; column_name: string; data_type: string }>>`
    SELECT c.table_name, c.column_name, c.data_type
    FROM information_schema.columns c
    WHERE c.table_schema = 'public' AND c.data_type IN ('json', 'jsonb')
      AND EXISTS (SELECT 1 FROM information_schema.columns w WHERE w.table_schema = 'public' AND w.table_name = c.table_name AND w.column_name = 'workspaceId')
      AND EXISTS (SELECT 1 FROM information_schema.columns i WHERE i.table_schema = 'public' AND i.table_name = c.table_name AND i.column_name = 'id')
    ORDER BY c.table_name, c.column_name`;
  return rows.filter((r) => models.has(r.table_name)).map((r) => ({ table: r.table_name, column: r.column_name, type: r.data_type === "jsonb" ? "jsonb" : "json" }));
}
