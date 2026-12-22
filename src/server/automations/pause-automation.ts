import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadAutomation } from "./load-automation";
import { automationIdSchema } from "./schemas";

// Pauses an automation that is on. Events that happen while it is paused are not run for it. Steps already waiting wait until it is on again.
export async function pauseAutomation(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "Automations can only be paused by a person.");
  const { automationId } = parseOrThrow(automationIdSchema, input);
  await requirePermission(ctx, "automations", "approve");
  const automation = await loadAutomation(ctx, automationId);
  if (automation.status !== "ENABLED") throw new ConflictError("Only an automation that is on can be paused.");
  const reason = "Paused by " + (ctx.actorName ?? "a member");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const done = await tx.automation.updateMany({ where: { id: automationId, status: "ENABLED" }, data: { status: "PAUSED", pausedReason: reason } });
    if (done.count !== 1) throw new ConflictError("This automation changed while you were pausing it. Reload and try again.");
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_PAUSED",
      resource: "automations",
      resourceId: automationId,
      summary: "Automation paused: " + automation.name,
      after: { status: "PAUSED", reason },
    });
    return { id: automationId };
  });
}
