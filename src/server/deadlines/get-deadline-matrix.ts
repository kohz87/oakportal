import type { Ctx } from "@/lib/ctx/types";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deadlineMatrixSchema } from "./schemas";
import { loadDeadlineMatrixRows } from "./load-deadline-matrix-rows";
import { groupDeadlineMatrix } from "./group-deadline-matrix";

// Matrix view: clients down, filing types across. Each cell is the next open due date and its status
// (overdue, due soon, upcoming), or the latest filed date when nothing is open. Waived and cancelled deadlines are left out.
// Every open deadline is read, so upcoming ones never fall off the end. Any from/to the caller sends is ignored.
export async function getDeadlineMatrix(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(deadlineMatrixSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const { rows, truncated } = await loadDeadlineMatrixRows(ctx, args);
  return { ...groupDeadlineMatrix(rows, storedDayKey(sgToday())), truncated };
}
