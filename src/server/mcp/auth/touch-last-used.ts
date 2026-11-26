import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

const TOUCH_INTERVAL_MS = 60 * 1000;

// Sets lastUsedAt, at most once a minute: the update only matches a token whose stamp is missing or older than that.
export async function touchLastUsed(ctx: Ctx, tokenId: string, now: Date): Promise<void> {
  const stale = new Date(now.getTime() - TOUCH_INTERVAL_MS);
  await getScopedDb(ctx).agentToken.updateMany({
    where: { id: tokenId, OR: [{ lastUsedAt: null }, { lastUsedAt: { lt: stale } }] },
    data: { lastUsedAt: now },
  });
}
