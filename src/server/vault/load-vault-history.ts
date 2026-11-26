import type { Ctx } from "@/lib/ctx/types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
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

// The latest 100 history lines of a document, newest first. Client uploads have no user and read "Client".
export async function loadVaultHistory(ctx: Ctx, db: VaultDb, processingDocumentId: string): Promise<VaultHistoryView[]> {
  const events = await db.documentStateEvent.findMany({
    where: { processingDocumentId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
    select: { id: true, eventType: true, fromState: true, toState: true, reason: true, actorUserId: true, createdAt: true },
  });
  const names = await loadUserNames(ctx, events.flatMap((event) => (event.actorUserId ? [event.actorUserId] : [])));
  return events.map((event) => ({
    id: event.id,
    eventType: event.eventType,
    fromState: event.fromState,
    toState: event.toState,
    reason: event.reason,
    actorName: event.actorUserId ? (names.get(event.actorUserId) ?? "Former team member") : "Client",
    createdAt: event.createdAt,
  }));
}
