"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createCalendar } from "@/server/calendar/create-calendar";
import { readFormText } from "../../../_shared/read-form-text";
import type { CalendarResult, CalendarState } from "./calendar-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Creates a Singapore business calendar and returns its id so the screen can open it.
export async function createCalendarAction(_previous: CalendarState, formData: FormData): Promise<CalendarResult> {
  try {
    const ctx = await requireCtx();
    const calendar = await createCalendar(ctx, { name: readFormText(formData, "name") });
    revalidatePath("/setup/calendar");
    if (!("weekendDays" in calendar)) return { ok: true, message: "Sent for approval." };
    return { ok: true, id: calendar.id };
  } catch (err) {
    return mapActionError(err);
  }
}
