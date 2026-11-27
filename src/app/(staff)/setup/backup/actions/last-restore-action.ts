"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { readLastRestore, type LastRestore } from "@/server/backups/read-last-restore";

// The last restore's audit outcome, for the dialog after a request that timed out. Null when there is none or it cannot be read.
export async function lastRestoreAction(): Promise<LastRestore | null> {
  try {
    return await readLastRestore(await requireCtx());
  } catch {
    return null;
  }
}
