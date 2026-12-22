import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadAutomation } from "./load-automation";
import { automationIdSchema } from "./schemas";

// Archives an automation (a soft delete): it stops matching at once, and its history stays. Steps still open are sent to Needs attention by the runner
// the next time it looks at them, as it always has for an archived automation.
export async function archiveAutomation(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "Automations can only be archived by a person.");
  const { automationId } = parseOrThrow(automationIdSchema, input);
  await requirePermission(ctx, "automations", "delete");
  const automation = await loadAutomation(ctx, automationId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const done = await tx.automation.updateMany({
      where: { id: automationId, deletedAt: null },
      data: { status: "ARCHIVED", deletedAt: new Date(), pausedReason: null },
    });
    if (done.count !== 1) throw new ConflictError("This automation is already archived.");
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_ARCHIVED",
      resource: "automations",
      resourceId: automationId,
      summary: "Archived automation " + automation.name,
      before: { status: automation.status },
      after: { status: "ARCHIVED" },
    });
    return { id: automationId };
  });
}
