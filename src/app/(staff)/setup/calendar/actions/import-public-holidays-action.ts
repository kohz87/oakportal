"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { importPublicHolidays } from "@/server/calendar/import-public-holidays";
import { readFormText } from "../../../_shared/read-form-text";
import type { CalendarResult, CalendarState } from "./calendar-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Loads the Singapore public holidays into a calendar. Manual holidays and days a person removed are kept.
export async function importPublicHolidaysAction(_previous: CalendarState, formData: FormData): Promise<CalendarResult> {
  try {
    const ctx = await requireCtx();
    const result = await importPublicHolidays(ctx, { calendarId: readFormText(formData, "calendarId") });
    revalidatePath("/setup/calendar");
    if (!("added" in result)) return { ok: true, message: "Sent for approval." };
    return {
      ok: true,
      message: "Added " + result.added + ", updated " + result.updated + ", kept " + result.kept + " (added by hand or removed by a person).",
    };
  } catch (err) {
    return mapActionError(err);
  }
}
