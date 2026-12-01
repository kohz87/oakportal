import { cache } from "react";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { scoreLinkUrl } from "@/lib/score/score-link-url";

// Where the "Open Score" link in Ask Score goes (see scoreLinkUrl): null when not connected or when the only address is the server's own.
// Cached per request. It needs no permission: the address is not a secret and the link only opens Score.
export const loadScoreBaseUrl = cache(async (ctx: Ctx): Promise<string | null> => {
  try {
    const row = await getScopedDb(ctx).scoreConnection.findFirst({
      where: { status: "CONNECTED" },
      select: { baseUrl: true },
    });
    return scoreLinkUrl(row?.baseUrl ?? null);
  } catch {
    return null;
  }
});
