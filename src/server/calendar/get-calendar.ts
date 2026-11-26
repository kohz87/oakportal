import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { calendarIdSchema } from "./schemas";
import { loadCalendarDto } from "./load-calendar-dto";

// One calendar with its active holidays, in date order.
export async function getCalendar(ctx: Ctx, input: unknown) {
  const { calendarId } = parseOrThrow(calendarIdSchema, input);
  await requirePermission(ctx, "calendar", "read");
  return loadCalendarDto(ctx, calendarId);
}
