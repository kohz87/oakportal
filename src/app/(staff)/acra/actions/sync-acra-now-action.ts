"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { startAcraSync, type StartAcraSyncResult } from "@/server/acra/sync/start-acra-sync";

export type SyncAcraNowState = StartAcraSyncResult;

// Starts a forced re-import of the ACRA mirror and returns at once. The checks and the background run are in startAcraSync.
export async function syncAcraNowAction(): Promise<SyncAcraNowState> {
  try {
    return await startAcraSync(await requireCtx());
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }
}
