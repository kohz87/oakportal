import { cache } from "react";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The address and the sealed secret of each kind's trigger that is switched on, by kind. Read once for each page.
export const readWorkTriggers = cache(async (ctx: Ctx) => {
  const triggers = await getScopedDb(ctx).scoreTrigger.findMany({ where: { enabled: true }, select: { kind: true, triggerUrl: true, secretEncrypted: true } });
  return new Map(triggers.map((trigger) => [trigger.kind as string, trigger]));
});
