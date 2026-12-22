import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";

// The steps of one automation in order. Read apart from the automation (the scoped client refuses relation includes).
export async function readAutomationSteps(ctx: Ctx, automationId: string) {
  return getScopedDb(ctx).automationStep.findMany({
    where: { automationId },
    orderBy: { position: "asc" },
    select: { id: true, position: true, actionType: true, config: true },
  });
}
