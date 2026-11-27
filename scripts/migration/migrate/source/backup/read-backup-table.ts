import type { OakcloudBackupHandle } from "@/server/migration-import/oakcloud-backup/backup-handle";
import type { TableRead } from "../source-port";
import { coerceRow } from "./coerce-row";
import { columnKindsFor } from "./column-kinds-for";
import { EXCLUDED_TABLES } from "./excluded-tables";
import type { GapPlan } from "./gap-plan-types";
import { matchesRead } from "./matches-read";
import { neededColumns } from "./needed-columns";
import { orderRows } from "./order-rows";
import { planBackupColumns } from "./plan-backup-columns";
import { projectRow } from "./project-row";
import { viewBackupRow } from "./view-backup-row";

// Reads one table from the backup the way the pg source reads it: filter, sort, then return the requested columns.
// A backup from an older Oakcloud lacks what the migrations it has not had create or add. A table such a migration creates reads as
// empty and a column it adds reads as its default; each adds a notice. Any other missing table or column throws (a blocker).
export async function readBackupTable(
  handle: OakcloudBackupHandle,
  read: TableRead,
  plan: GapPlan,
  notices: Set<string>,
): Promise<Record<string, unknown>[]> {
  const traced = plan.trace(read.table, null);
  const entry = handle.manifest.tables.find((table) => table.name === traced.table || table.name === read.table);
  if (entry === undefined) {
    // Oakcloud leaves these tables out of a backup on purpose (the ACRA register is downloaded again by its sync).
    if (EXCLUDED_TABLES.has(read.table)) return [];
    if (traced.tableCreatedBy !== null) {
      notices.add("Table " + read.table + " is created by Oakcloud update " + traced.tableCreatedBy + ", which this backup does not have; it is read as empty.");
      return [];
    }
    throw new Error(
      "The backup has no table " + read.table + ", and no Oakcloud update missing from it creates it: the backup does not match this importer.",
    );
  }
  // S3: a table a missing update (re-)creates is not the backup's table of that name; the schema check blocks that case first.
  if (traced.tableCreatedBy !== null) {
    throw new Error(
      "The backup holds a table " + read.table + ", but Oakcloud update " + traced.tableCreatedBy + " creates it and this backup does not have that update: the older table is not the one this importer reads.",
    );
  }
  const columns = neededColumns(read);
  const kinds = columnKindsFor(read.table);
  const filterColumns = new Set<string>([...Object.keys(read.equals ?? {}), ...(read.notNull ?? []), ...(read.isNull ?? []), ...(read.tenant ? [read.tenant.column] : [])]);
  const sources = planBackupColumns(read.table, entry.name, entry.columns, columns, plan, notices, {
    tenantColumn: read.tenant?.column,
    filterColumns,
    kinds,
  });
  const exact = new Set(
    sources.flatMap(({ column, source }) => (source !== null && (kinds[column] === "numeric" || kinds[column] === "bigint") ? [source] : [])),
  );
  const matched: Record<string, unknown>[] = [];
  for await (const raw of handle.readTableRows(entry.name, exact)) {
    const view = viewBackupRow(raw, sources);
    if (matchesRead(view, read)) matched.push(coerceRow(view, columns, kinds));
  }
  orderRows(matched, read.orderBy ?? []);
  return matched.map((row) => projectRow(row, read.columns));
}
