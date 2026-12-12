"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { previewWeekendDays } from "@/server/calendar/preview-weekend-days";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Says how many open deadlines a weekend-day change would move. Read only, so nothing is revalidated.
export async function previewWeekendDaysAction(calendarId: string, weekendDays: number[]): Promise<ActionResult<{ moving: number }>> {
  try {
    const ctx = await requireCtx();
    const { moving } = await previewWeekendDays(ctx, { calendarId, weekendDays });
    return { ok: true, moving };
  } catch (err) {
    return mapActionError(err);
  }
}
