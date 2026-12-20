import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Frees the sync lock, only if this run's token still holds it. A run that was taken over releases nothing.
export async function releaseAcraSyncLock(ctx: Ctx, token: string): Promise<void> {
  await getScopedDb(ctx).acraSyncState.updateMany({
    where: { id: "main", lockRunId: token },
    data: { lockRunId: null, lockHeartbeatAt: null, lastStartedAt: null },
  });
}
