"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addHoliday } from "@/server/calendar/add-holiday";
import { readFormText } from "../../../_shared/read-form-text";
import { readOptionalText } from "../../../_shared/read-optional-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Adds a manual holiday to a calendar.
export async function addHolidayAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await addHoliday(ctx, {
      calendarId: readFormText(formData, "calendarId"),
      date: readFormText(formData, "date"),
      name: readFormText(formData, "name"),
      description: readOptionalText(formData, "description"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/calendar");
  return { ok: true };
}
