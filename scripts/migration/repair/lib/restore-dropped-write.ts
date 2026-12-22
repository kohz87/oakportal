import type { PrismaClient } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { MigrationContext } from "../../migrate/context/types";
import { delegateFor } from "../../migrate/engine/delegate-for";
import { writeFieldPositions } from "@/server/forms/write-field-positions";
import type { RestoreFound } from "./restore-dropped-types";

const TRANSACTION_MS = 10 * 60 * 1000;

// Adds the rows in one transaction, with one audit entry (ids and counts, no values). Only creates: a row that
// is already there was filtered out before, and the create would fail rather than overwrite it.
export async function restoreDroppedWrite(
  db: PrismaClient,
  ctx: MigrationContext,
  slug: string,
  found: RestoreFound[],
): Promise<void> {
  await db.$transaction(
    async (tx) => {
      const inTx = { ...ctx, target: tx as unknown as PrismaClient };
      for (const { report, rows, orders } of found) {
        const delegate = delegateFor(inTx, report.table);
        for (const row of rows) await delegate.create({ data: row.data });
        // Every question of the form is numbered 1, 2, 3 ... in its new order, as the builder does; nothing else on them changes.
        for (const order of orders) await writeFieldPositions(tx, order.formId, order.ids);
      }
      const counts = Object.fromEntries(found.filter((f) => f.rows.length > 0).map((f) => [f.report.table, f.rows.length]));
      await writeAudit(tx, makeSystemCtx(ctx.workspaceId, "restore-dropped-rows tool"), {
        action: "IMPORT_ROWS_RESTORED",
        resource: "workspace",
        resourceId: ctx.workspaceId,
        summary: "Rows the Oakcloud import had skipped were added to " + slug + " from the same backup (" + Object.entries(counts).map(([t, n]) => n + " " + t).join(", ") + ").",
        after: { counts, ids: Object.fromEntries(found.map((f) => [f.report.table, f.report.ids])) },
      });
    },
    { timeout: TRANSACTION_MS, maxWait: 10_000 },
  );
}
