import type { Prisma } from "@/generated/prisma/client";
import { purgeQuote } from "../../../../scripts/migration/repair/lib/purge-quote";
import type { BackupRow } from "./restore-types";

const BATCH_ROWS = 1000;
const BATCH_CHARS = 8_000_000;

// Puts rows back into one table. Postgres reads each JSON batch against the table's own column types (jsonb_populate_recordset),
// so dates, BigInt and Decimal text, enums, arrays and Json columns come back exactly as they were. merge keeps rows that
// already exist (Role, AuditLog). With columns (a backup from an earlier version) only those columns are written, so the others
// take their default or NULL. Returns how many rows were written.
export async function insertModelRows(tx: Prisma.TransactionClient, model: string, rows: BackupRow[], merge: boolean, columns?: string[]): Promise<number> {
  const table = purgeQuote(model);
  const list = columns ? columns.map(purgeQuote).join(", ") : null;
  const sql =
    "INSERT INTO " + table + (list ? " (" + list + ")" : "") + " SELECT " + (list ?? "*") + " FROM jsonb_populate_recordset(NULL::" + table + ", $1::jsonb)" +
    (merge ? " ON CONFLICT DO NOTHING" : "");
  let written = 0;
  let batch: string[] = [];
  let chars = 0;
  const flush = async () => {
    if (batch.length === 0) return;
    written += await tx.$executeRawUnsafe(sql, "[" + batch.join(",") + "]");
    batch = [];
    chars = 0;
  };
  for (const row of rows) {
    const text = JSON.stringify(row);
    batch.push(text);
    chars += text.length;
    if (batch.length >= BATCH_ROWS || chars >= BATCH_CHARS) await flush();
  }
  await flush();
  return written;
}
