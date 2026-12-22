import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AcraLockLostError } from "./acra-lock-lost-error";

export interface AcraSyncStatePatch {
  lastCompletedAt?: Date | null;
  lastError?: string | null;
  /** The drops and per-dataset counts of a run refused for a drop in rows (see AcraShrunkError); Prisma.DbNull clears them. */
  refusedDrops?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  refusedCounts?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  smallerAccepted?: boolean;
  /** How many companies the run changed; null when their update failed. */
  companiesUpdated?: number | null;
}

// Saves part of the workspace's sync state row (id "main") for the run that holds the lock. The write is conditional on the run's token:
// a run that was taken over throws AcraLockLostError and changes nothing.
export async function writeAcraSyncState(ctx: Ctx, token: string, patch: AcraSyncStatePatch): Promise<void> {
  const updated = await getScopedDb(ctx).acraSyncState.updateMany({ where: { id: "main", lockRunId: token }, data: patch });
  if (updated.count !== 1) throw new AcraLockLostError();
}
