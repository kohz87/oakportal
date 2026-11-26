import { cache } from "react";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The address of this workspace's connected Score team, for the "Open Score" link in Ask Score. Null when not connected.
// Cached per request. It needs no permission: the address is not a secret and the link only opens Score.
export const loadScoreBaseUrl = cache(async (ctx: Ctx): Promise<string | null> => {
  try {
    const row = await getScopedDb(ctx).scoreConnection.findFirst({
      where: { status: "CONNECTED" },
      select: { baseUrl: true },
    });
    return row?.baseUrl ?? null;
  } catch {
    return null;
  }
});
