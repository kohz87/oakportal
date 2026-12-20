import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AcraLockLostError } from "./acra-lock-lost-error";

// The run's heartbeat: each call says "still alive" on the sync state row, and throws AcraLockLostError when the row no longer
// carries this run's token. Called at every dataset and every batch, so a dead process frees the lock within the stale window.
export function makeAcraLockBeat(ctx: Ctx, token: string): () => Promise<void> {
  return async () => {
    const beat = await getScopedDb(ctx).acraSyncState.updateMany({
      where: { id: "main", lockRunId: token },
      data: { lockHeartbeatAt: new Date() },
    });
    if (beat.count !== 1) throw new AcraLockLostError();
  };
}
