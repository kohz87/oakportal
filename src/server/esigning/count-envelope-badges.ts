import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { effectiveStatusWhere } from "./effective-status-where";

// Two counts for the tabs and the dock: envelopes waiting on a signer (sent or in progress, the E-signing tab badge)
// (not counting those past their expiry) and envelopes that need the sender's attention (declined, the same set as the Needs attention tab; drafts have their own tab).
export async function countEnvelopeBadges(ctx: Ctx): Promise<{ waiting: number; attention: number }> {
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const now = new Date();
  const [waiting, attention] = await Promise.all([
    scoped.esigningEnvelope.count({ where: { deletedAt: null, ...effectiveStatusWhere(["SENT", "IN_PROGRESS"], now) } as never }),
    scoped.esigningEnvelope.count({ where: { deletedAt: null, status: "DECLINED" } }),
  ]);
  return { waiting, attention };
}
