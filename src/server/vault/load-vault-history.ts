import type { Ctx } from "@/lib/ctx/types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { VAULT_HISTORY_LIMIT } from "./vault-constants";
import type { VaultDb } from "./vault-db";

export interface VaultHistoryView {
  id: string;
  eventType: string;
  fromState: string | null;
  toState: string | null;
  reason: string | null;
  actorName: string;
  createdAt: Date;
}

// The latest history lines of a document (VAULT_HISTORY_LIMIT at most), newest first; cut says whether older ones were left out. Client uploads have no user and read "Client".
export async function loadVaultHistory(ctx: Ctx, db: VaultDb, processingDocumentId: string): Promise<{ events: VaultHistoryView[]; cut: boolean }> {
  const found = await db.documentStateEvent.findMany({
    where: { processingDocumentId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    // One more than is listed, to know whether any are left out.
    take: VAULT_HISTORY_LIMIT + 1,
    select: { id: true, eventType: true, fromState: true, toState: true, reason: true, actorUserId: true, createdAt: true },
  });
  const events = found.slice(0, VAULT_HISTORY_LIMIT);
  const names = await loadUserNames(ctx, events.flatMap((event) => (event.actorUserId ? [event.actorUserId] : [])));
  const views = events.map((event) => ({
    id: event.id,
    eventType: event.eventType,
    fromState: event.fromState,
    toState: event.toState,
    reason: event.reason,
    actorName: event.actorUserId ? (names.get(event.actorUserId) ?? "Former team member") : "Client",
    createdAt: event.createdAt,
  }));
  return { events: views, cut: found.length > VAULT_HISTORY_LIMIT };
}
