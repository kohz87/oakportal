import type { Ctx } from "@/lib/ctx/types";
import { getGraphToken } from "@/lib/graph/get-graph-token";
import { auditCalendarSync } from "./audit-calendar-sync";
import { dbLinkStore } from "./db-link-store";
import type { CalendarCounts, CalendarTarget } from "./calendar-types";
import type { FirmCalendarSyncResult } from "./firm-calendar-result";
import type { FirmCalendarSettings } from "./firm-calendar-settings";
import { loadCalendarEntries } from "./load-calendar-entries";
import { loadEventLinks } from "./load-event-links";
import { loadRememberedCalendarId } from "./load-remembered-calendar-id";
import { reconcileFirmCalendar } from "./reconcile-firm-calendar";
import { rememberFirmCalendar } from "./remember-firm-calendar";
import { resolveFirmCalendar } from "./resolve-firm-calendar";
import { toDesiredEvent } from "./to-desired-event";

// One sync, with the workspace lock already held and the permission already checked: find or create the calendar, clear our events out of the old
// calendar when the calendar changed, remember the new one, then make it match the open deadlines and tasks.
// The audit entry is written in a finally, so a run that stops half-way (refused, throttled) still records what it changed, with the counts so far.
export async function runFirmCalendarSync(ctx: Ctx, settings: FirmCalendarSettings, now: Date = new Date()): Promise<FirmCalendarSyncResult> {
  const { connectorId, values } = settings;
  const counts: CalendarCounts = { created: 0, updated: 0, deleted: 0, failed: 0 };
  let calendarCreated = false;
  let message = "";
  try {
    const token = await getGraphToken({ tenantId: values.tenantId, clientId: values.clientId, clientSecret: values.clientSecret });
    const remembered = await loadRememberedCalendarId(ctx, connectorId);
    const calendar = await resolveFirmCalendar(token, values.mailbox, values.calendarName, remembered);
    calendarCreated = calendar.created;
    const store = dbLinkStore(ctx, connectorId);
    const target: CalendarTarget = { token, mailbox: values.mailbox, calendarId: calendar.calendarId, workspaceId: ctx.workspaceId };
    const changed = remembered !== null && remembered !== calendar.calendarId;
    // The old calendar is still there: take our events out of it first (this workspace's tag only), so staff who added it stop seeing them.
    if (changed && calendar.rememberedExists) await reconcileFirmCalendar({ ...target, calendarId: remembered }, [], [], store, counts);
    await rememberFirmCalendar(ctx, connectorId, calendar.calendarId, values.calendarName, changed);
    const desired = (await loadCalendarEntries(ctx, now)).map(toDesiredEvent);
    await reconcileFirmCalendar(target, desired, await loadEventLinks(ctx, connectorId), store, counts);
  } finally {
    message = await auditCalendarSync(ctx, connectorId, counts, calendarCreated);
  }
  return { ran: true, ...counts, calendarCreated, message };
}
