import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

export async function loadRule(ctx: Ctx, ruleId: string) {
  const rule = await getScopedDb(ctx).deadlineRule.findFirst({ where: { id: ruleId } });
  if (!rule) throw new NotFoundError("Deadline rule not found.");
  return rule;
}
