import type { PrismaClient } from "@/generated/prisma/client";
import { scrubSensitiveJson } from "../migrate/transform/scrub-sensitive-json";
import type { JsonColumn } from "./list-json-columns";

const BATCH = 500;

// Scrubs one JSON column of one workspace in place (ID-number keys dropped, NRIC/FIN-shaped strings masked). Table and column
// names come from the database's own catalogue and are quoted. Returns how many rows it looked at and how many it changed (or would
// change, in a dry run). Values are never printed.
export async function scrubJsonColumn(db: PrismaClient, workspaceId: string, target: JsonColumn, dryRun: boolean): Promise<{ scanned: number; changed: number }> {
  const table = '"' + target.table.replace(/"/g, '""') + '"';
  const column = '"' + target.column.replace(/"/g, '""') + '"';
  let after = "";
  let scanned = 0;
  let changed = 0;
  for (;;) {
    const rows = await db.$queryRawUnsafe<Array<{ id: string; v: string }>>(
      `SELECT "id", ${column}::text AS v FROM ${table} WHERE "workspaceId" = $1 AND ${column} IS NOT NULL AND "id" > $2 ORDER BY "id" LIMIT ${BATCH}`,
      workspaceId,
      after,
    );
    if (rows.length === 0) return { scanned, changed };
    for (const row of rows) {
      scanned += 1;
      const before: unknown = JSON.parse(row.v);
      const scrubbed = scrubSensitiveJson(before);
      if (JSON.stringify(scrubbed) === JSON.stringify(before)) continue;
      changed += 1;
      if (!dryRun) {
        await db.$executeRawUnsafe(`UPDATE ${table} SET ${column} = $1::${target.type} WHERE "id" = $2 AND "workspaceId" = $3`, JSON.stringify(scrubbed), row.id, workspaceId);
      }
    }
    after = rows[rows.length - 1].id;
  }
}
