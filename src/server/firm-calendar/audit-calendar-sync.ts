import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { CalendarCounts } from "./calendar-types";
import { firmCalendarMessage } from "./firm-calendar-message";

// One audit entry for a sync that changed something (or made the calendar), with the counts so far. None when all was in place: a call that
// keeps failing is in the result line and the job log, not a new audit entry every half hour. Returns the line used as the summary.
export async function auditCalendarSync(ctx: Ctx, connectorId: string, counts: CalendarCounts, calendarCreated: boolean): Promise<string> {
  const message = firmCalendarMessage({ ran: true, ...counts, calendarCreated });
  if (counts.created + counts.updated + counts.deleted > 0 || calendarCreated) {
    await getScopedDb(ctx).$transaction((tx) => writeAudit(tx, ctx, { action: "FIRM_CALENDAR_SYNCED", resource: "connectors", resourceId: connectorId, summary: message }));
  }
  return message;
}
