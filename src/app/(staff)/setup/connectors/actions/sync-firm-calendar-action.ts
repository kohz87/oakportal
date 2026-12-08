"use server";

import { revalidatePath } from "next/cache";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { syncFirmCalendar } from "@/server/firm-calendar/sync-firm-calendar";

export type SyncFirmCalendarActionResult = { ok: true; message: string } | { ok: false; error: string };

// "Sync calendar now": puts open deadlines and task due dates on the firm calendar of this Microsoft 365 connector.
export async function syncFirmCalendarAction(connectorId: string): Promise<SyncFirmCalendarActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await syncFirmCalendar(ctx, { connectorId });
    revalidatePath("/setup/connectors");
    return { ok: true, message: result.message };
  } catch (err) {
    return { ok: false, error: mapActionError(err).error };
  }
}
