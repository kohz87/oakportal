import { randomUUID } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ACRA_SYNC_LOCK_STALE_MS } from "./acra-sync-config";

// Takes the sync lock and returns the run's token, or null when another run holds it. The lock is free when no run claimed it or the
// holder's heartbeat is older than the stale window (it died). One conditional update decides, so two runs racing cannot both win.
// Every later write of the run checks the token, so a run that was taken over cannot touch what the new owner does.
export async function claimAcraSyncLock(ctx: Ctx): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  const token = randomUUID();
  const now = new Date();
  const existing = await scoped.acraSyncState.findFirst({ where: { id: "main" }, select: { id: true } });
  if (!existing) {
    try {
      await scoped.acraSyncState.create({
        data: { workspaceId: ctx.workspaceId, id: "main", lockRunId: token, lockHeartbeatAt: now, lastStartedAt: now },
      });
      return token;
    } catch (err) {
      // Another run created the row first (P2002); fall through to the conditional update below.
      if ((err as { code?: string } | null)?.code !== "P2002") throw err;
    }
  }
  const claimed = await scoped.acraSyncState.updateMany({
    where: {
      id: "main",
      OR: [{ lockHeartbeatAt: null }, { lockHeartbeatAt: { lt: new Date(now.getTime() - ACRA_SYNC_LOCK_STALE_MS) } }],
    },
    data: { lockRunId: token, lockHeartbeatAt: now, lastStartedAt: now },
  });
  return claimed.count === 1 ? token : null;
}
