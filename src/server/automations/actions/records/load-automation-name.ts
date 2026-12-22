import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The bare name of the automation, as intake shows it ("From automation <name>") and as the audit trail names it.
export async function loadAutomationName(ctx: Ctx, automationId: string): Promise<string> {
  const automation = await getScopedDb(ctx).automation.findFirst({ where: { id: automationId }, select: { name: true } });
  if (!automation) throw new NotFoundError("The automation no longer exists.");
  return automation.name;
}
