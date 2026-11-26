import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import { resourceForKind } from "./resource-for-kind";

// Whether the hand-to-Score button shows for this kind: a signed-in person (never an agent), the trigger is switched on,
// and the person can read the records it covers. A failed read hides the button.
export async function canHandToScore(ctx: Ctx, kind: ScoreTriggerKindName): Promise<boolean> {
  if (ctx.actor !== "person" || ctx.userId === null) return false;
  try {
    if (!(await hasPermission(ctx, resourceForKind(kind) as Parameters<typeof hasPermission>[1], "read"))) return false;
    const trigger = await getScopedDb(ctx).scoreTrigger.findFirst({ where: { kind }, select: { enabled: true } });
    return trigger?.enabled === true;
  } catch {
    return false;
  }
}
