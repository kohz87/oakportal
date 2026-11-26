"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeHoliday } from "@/server/calendar/remove-holiday";
import { readFormText } from "../../../_shared/read-form-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Removes a holiday from a calendar. The service keeps the row so a later import does not bring it back.
export async function removeHolidayAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeHoliday(ctx, {
      calendarId: readFormText(formData, "calendarId"),
      date: readFormText(formData, "date"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/calendar");
  return { ok: true };
}
