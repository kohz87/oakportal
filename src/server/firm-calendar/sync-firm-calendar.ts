import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonConnector } from "@/server/connectors/assert-person-connector";
import type { FirmCalendarSyncResult } from "./firm-calendar-result";
import { firmCalendarSettings } from "./firm-calendar-settings";
import { plainSyncError } from "./plain-sync-error";
import { runFirmCalendarSync } from "./run-firm-calendar-sync";

const syncInput = z.object({ connectorId: z.string().min(1).max(100).optional() });

const NOTHING = { created: 0, updated: 0, deleted: 0, failed: 0, calendarCreated: false };

// Puts the open deadlines and tasks (next 180 days) on the firm calendar of the shared mailbox, and updates and removes events as they change.
// Used by the "Sync calendar now" button (a person with permission to change connectors) and by the background job (as the system).
// One run at a time per workspace: a second run that starts meanwhile does nothing. With a connectorId (the button) only that connector is used and
// one that is not ready, or is not the one the job keeps, is an error; without one (the job) a workspace with no ready connector is skipped quietly.
export async function syncFirmCalendar(ctx: Ctx, input: unknown = {}): Promise<FirmCalendarSyncResult> {
  const req = parseOrThrow(syncInput, input);
  assertPersonConnector(ctx);
  await requirePermission(ctx, "connectors", "update");
  const settings = await firmCalendarSettings(ctx, req.connectorId);
  if (!settings) {
    if (req.connectorId) throw new ConflictError("Switch the connector on, turn on the firm calendar and enter the shared mailbox first.");
    return { ran: false, ...NOTHING, message: "No Microsoft 365 calendar is set up." };
  }
  // The job keeps the workspace's one Microsoft 365 connector only, so the button may not fill a calendar from any other one (it would never be kept up to date).
  const kept = req.connectorId ? await firmCalendarSettings(ctx) : null;
  if (req.connectorId && kept?.connectorId !== settings.connectorId) {
    if (kept === null) throw new ConflictError("Make this connector the default to keep the calendar from it.");
    throw new ConflictError("The firm calendar is kept by another Microsoft 365 connector of this workspace (the default one, else the only enabled one). Sync from that connector.");
  }
  const locked = await withAdvisoryLock("firm-calendar:" + ctx.workspaceId, () => runFirmCalendarSync(ctx, settings).catch((err: unknown) => Promise.reject(plainSyncError(err))));
  return locked.ran ? locked.value : { ran: false, ...NOTHING, message: "A calendar sync is already running." };
}
