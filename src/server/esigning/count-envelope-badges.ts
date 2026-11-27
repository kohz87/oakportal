import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Two counts for the tabs and the dock: envelopes waiting on a signer (sent or in progress, the E-signing tab badge)
// and envelopes that need the sender's attention (drafts and declined, the Attention tab).
export async function countEnvelopeBadges(ctx: Ctx): Promise<{ waiting: number; attention: number }> {
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const [waiting, attention] = await Promise.all([
    scoped.esigningEnvelope.count({ where: { deletedAt: null, status: { in: ["SENT", "IN_PROGRESS"] } } }),
    scoped.esigningEnvelope.count({ where: { deletedAt: null, status: { in: ["DRAFT", "DECLINED"] } } }),
  ]);
  return { waiting, attention };
}
