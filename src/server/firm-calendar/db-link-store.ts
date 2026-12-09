import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { LinkStore } from "./calendar-types";

// The link rows of one connector, kept in CalendarEventLink. One row per source; a second save of the same source replaces the event id and hash.
export function dbLinkStore(ctx: Ctx, connectorId: string): LinkStore {
  const scoped = getScopedDb(ctx);
  return {
    async save(kind, sourceId, eventId, contentHash) {
      const now = new Date();
      await scoped.calendarEventLink.upsert({
        where: { workspaceId_connectorId_sourceKind_sourceId: { workspaceId: ctx.workspaceId, connectorId, sourceKind: kind, sourceId } },
        create: { workspaceId: ctx.workspaceId, connectorId, sourceKind: kind, sourceId, eventId, contentHash, syncedAt: now },
        update: { eventId, contentHash, syncedAt: now },
      });
    },
    async drop(kind, sourceId) {
      await scoped.calendarEventLink.deleteMany({ where: { connectorId, sourceKind: kind, sourceId } });
    },
  };
}
