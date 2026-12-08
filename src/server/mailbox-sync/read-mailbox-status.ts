import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadMailboxTarget } from "./load-mailbox-target";
import type { MailboxStatus } from "./mailbox-status";

// The last sync time and outcome of the shared mailbox. Needs communication:read. Holds no mail content.
export async function readMailboxStatus(ctx: Ctx): Promise<MailboxStatus> {
  await requirePermission(ctx, "communication", "read");
  const target = await loadMailboxTarget(ctx);
  if (!target) return { configured: false, syncedAt: null, ok: true, error: null, linked: 0 };
  const states = await getScopedDb(ctx).mailboxSyncState.findMany({ where: { connectorId: target.connectorId } });
  const times = states.flatMap((state) => (state.lastSyncedAt ? [state.lastSyncedAt.getTime()] : []));
  const failed = states.filter((state) => state.lastStatus === "failed");
  // A failure shows its own text (never another folder's note); the notes of emails left out show only when every folder finished.
  const notes = states.flatMap((state) => (state.lastError ? [state.lastError] : []));
  return {
    configured: true,
    syncedAt: times.length > 0 ? new Date(Math.max(...times)) : null,
    ok: failed.length === 0,
    error: failed.length > 0 ? (failed.find((state) => state.lastError)?.lastError ?? null) : notes.length > 0 ? notes.join(" ") : null,
    linked: states.reduce((sum, state) => sum + state.messagesLinked, 0),
  };
}
