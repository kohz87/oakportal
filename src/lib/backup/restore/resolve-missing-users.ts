import type { Prisma } from "@/generated/prisma/client";
import type { BackupRow, UserReference } from "./restore-types";

// People are global accounts, not part of a backup. A backup row may name an account that has been deleted since. An optional
// link to it is cleared; a row that only exists for that account (its link cascades) is skipped; anything else stops the restore
// with a message. Changes the rows in place.
export async function resolveMissingUsers(
  tx: Prisma.TransactionClient,
  refs: readonly UserReference[],
  rows: Record<string, BackupRow[]>,
): Promise<{ cleared: number; skipped: number }> {
  let cleared = 0;
  let skipped = 0;
  for (const ref of refs) {
    const list = rows[ref.table] ?? [];
    const named = [...new Set(list.map((row) => row[ref.column]).filter((value): value is string => typeof value === "string"))];
    if (named.length === 0) continue;
    const found = await tx.user.findMany({ where: { id: { in: named } }, select: { id: true } });
    const present = new Set(found.map((user) => user.id));
    const kept: BackupRow[] = [];
    for (const row of list) {
      const value = row[ref.column];
      if (typeof value !== "string" || present.has(value)) {
        kept.push(row);
      } else if (!ref.notNull) {
        row[ref.column] = null;
        cleared += 1;
        kept.push(row);
      } else if (ref.cascade) {
        skipped += 1;
      } else {
        throw new Error("The backup names a person whose account has been deleted (" + ref.table + "), so it cannot be restored as it is.");
      }
    }
    rows[ref.table] = kept;
  }
  return { cleared, skipped };
}
