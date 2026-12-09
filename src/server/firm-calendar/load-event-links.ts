import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { EventLinkRow } from "./calendar-types";

// The link rows of one connector.
export async function loadEventLinks(ctx: Ctx, connectorId: string): Promise<EventLinkRow[]> {
  const rows = await getScopedDb(ctx).calendarEventLink.findMany({ where: { connectorId } });
  return rows.map((row) => ({ kind: row.sourceKind, sourceId: row.sourceId, eventId: row.eventId, contentHash: row.contentHash }));
}
