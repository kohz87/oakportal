import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The workspace letterhead when it is switched on, otherwise null.
export async function loadLetterhead(ctx: Ctx) {
  return getScopedDb(ctx).workspaceLetterhead.findFirst({ where: { isEnabled: true } });
}

