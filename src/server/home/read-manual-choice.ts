import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Whether this person chose "Do it myself" for the Home item.
export async function readManualChoice(ctx: Ctx, itemKey: string): Promise<boolean> {
  if (ctx.userId === null) return false;
  const row = await getScopedDb(ctx).scoreManualChoice.findFirst({
    where: { userId: ctx.userId, itemKey },
    select: { id: true },
  });
  return row !== null;
}
