import type { Prisma } from "@/generated/prisma/client";
import { purgeQuote } from "../../../../scripts/migration/repair/lib/purge-quote";
import type { CycleFixup } from "./detach-cycle-columns";

const BATCH_ROWS = 1000;

// Writes the saved circular-link values (a document's previous version, a rule's current version, a parent) back.
export async function applyCycleFixups(tx: Prisma.TransactionClient, table: string, fixups: CycleFixup[]): Promise<void> {
  const quoted = purgeQuote(table);
  for (const fixup of fixups) {
    const column = purgeQuote(fixup.column);
    const sql =
      "UPDATE " + quoted + " t SET " + column + " = s." + column +
      " FROM jsonb_populate_recordset(NULL::" + quoted + ", $1::jsonb) s WHERE t.\"id\" = s.\"id\"";
    for (let at = 0; at < fixup.rows.length; at += BATCH_ROWS) {
      await tx.$executeRawUnsafe(sql, JSON.stringify(fixup.rows.slice(at, at + BATCH_ROWS)));
    }
  }
}
