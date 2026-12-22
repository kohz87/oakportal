import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Pending intake items: all of them (the Intake inbox tab and the dock) and those that came from an agent
// (the MCP and agents tab). Same reading of the source as intakeKindOf.
export async function countPendingIntake(ctx: Ctx): Promise<{ total: number; agent: number }> {
  await requirePermission(ctx, "intake", "read");
  const scoped = getScopedDb(ctx);
  const [total, agent] = await Promise.all([
    scoped.proposal.count({ where: { status: "PENDING" } }),
    scoped.proposal.count({
      where: {
        status: "PENDING",
        OR: [{ sourceKind: "AGENT" }, { sourceKind: null, source: { notIn: ["FORM", "BIZFILE", "DOCUMENT", "EMAIL", "AUTOMATION"] } }],
      },
    }),
  ]);
  return { total, agent };
}
