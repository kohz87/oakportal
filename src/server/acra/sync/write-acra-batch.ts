import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AcraLockLostError } from "./acra-lock-lost-error";
import { ACRA_BATCH_TRANSACTION_TIMEOUT_MS } from "./acra-sync-config";
import type { AcraStoredRow } from "./to-stored-acra-row";

// Writes one batch of mapped rows, each stamped with the run's id (the commit deletes the rows another run wrote): the rows' UENs are deleted and inserted again in one transaction, so a UEN already in the table is
// replaced with the new snapshot and no batch can leave a UEN half-written. A UEN repeated inside the batch keeps its last row. Returns the number of rows written (after the repeats are removed).
// The first statement checks that the run still holds the sync lock (and is its heartbeat); a run that was taken over throws
// AcraLockLostError before it deletes or inserts anything, since the new owner's rows are not its to replace.
export async function writeAcraBatch(ctx: Ctx, lockRunId: string, rows: AcraStoredRow[]): Promise<number> {
  if (rows.length === 0) return 0;
  const unique = [...new Map(rows.map((row) => [row.uen, row])).values()];
  await getScopedDb(ctx).$transaction(
    async (tx) => {
      const owned = await tx.acraSyncState.updateMany({ where: { id: "main", lockRunId }, data: { lockHeartbeatAt: new Date() } });
      if (owned.count !== 1) throw new AcraLockLostError();
      await tx.acraEntity.deleteMany({ where: { uen: { in: unique.map((row) => row.uen) } } });
      await tx.acraEntity.createMany({ data: unique.map((row) => ({ ...row, workspaceId: ctx.workspaceId, syncRunId: lockRunId })) });
    },
    { timeout: ACRA_BATCH_TRANSACTION_TIMEOUT_MS },
  );
  return unique.length;
}
