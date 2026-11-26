import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deadlineRangeSchema } from "./schemas";
import { loadDeadlineRowsInRange } from "./load-deadline-rows-in-range";
import { groupDeadlineCalendar } from "./group-deadline-calendar";

// Calendar view: one entry per due day in the range.
export async function getDeadlineCalendar(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(deadlineRangeSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const { rows, truncated } = await loadDeadlineRowsInRange(ctx, args);
  return { days: groupDeadlineCalendar(rows), truncated };
}
