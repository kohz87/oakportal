"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateCalendar } from "@/server/calendar/update-calendar";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Saves the weekend days of a calendar. The service bumps the calendar revision when they change.
export async function updateWeekendDaysAction(calendarId: string, weekendDays: number[]): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateCalendar(ctx, { calendarId, weekendDays });
    revalidatePath("/setup/calendar");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
