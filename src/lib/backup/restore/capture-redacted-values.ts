import type { Prisma } from "@/generated/prisma/client";
import { purgeQuote } from "../../../../scripts/migration/repair/lib/purge-quote";
import { REDACTED_COLUMNS } from "@/server/backups/redact-backup-rows";
import { REDACTED_HASH_COLUMNS } from "./redacted-hash-columns";

// model -> row id -> the live values of the redacted columns and of their lookup hash.
export type RedactedCapture = Map<string, Map<string, Record<string, unknown>>>;

// Reads, before anything is deleted, the link copies and message bodies that backups blank, so a restore can put them back.
export async function captureRedactedValues(tx: Prisma.TransactionClient, workspaceId: string): Promise<RedactedCapture> {
  const capture: RedactedCapture = new Map();
  for (const [model, columns] of Object.entries(REDACTED_COLUMNS)) {
    const hash = REDACTED_HASH_COLUMNS[model];
    const names = ["id", ...(hash ? [hash] : []), ...Object.keys(columns)];
    const sql = "SELECT " + names.map(purgeQuote).join(", ") + " FROM " + purgeQuote(model) + ' WHERE "workspaceId" = $1';
    const rows = await tx.$queryRawUnsafe<Record<string, unknown>[]>(sql, workspaceId);
    capture.set(model, new Map(rows.map((row) => [String(row.id), row])));
  }
  return capture;
}
