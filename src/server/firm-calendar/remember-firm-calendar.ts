import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Keeps the calendar's id and name for the connector (one row), so a later run can tell which calendar it used. When the calendar is another one
// than before (renamed in the settings, or deleted in Outlook), the link rows describe events of the old calendar, so they go in the same step:
// the next reconcile then fills the new calendar, and takes over any of our tagged events already in it.
export async function rememberFirmCalendar(ctx: Ctx, connectorId: string, calendarId: string, name: string, dropLinks: boolean): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    if (dropLinks) await tx.calendarEventLink.deleteMany({ where: { connectorId } });
    await tx.firmCalendar.upsert({
      where: { workspaceId_connectorId: { workspaceId: ctx.workspaceId, connectorId } },
      create: { workspaceId: ctx.workspaceId, connectorId, calendarId, name },
      update: { calendarId, name },
    });
  });
}
