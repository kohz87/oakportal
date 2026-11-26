import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";

// Score counts as connected when this workspace has a CONNECTED Score connection. A failed read means not connected.
export async function isScoreConnected(ctx: Ctx): Promise<boolean> {
  try {
    const row = await getScopedDb(ctx).scoreConnection.findFirst({
      where: { status: "CONNECTED" },
      select: { id: true },
    });
    return row !== null;
  } catch (err) {
    logger.error("home score connection read failed", { message: errorMessage(err) });
    return false;
  }
}
