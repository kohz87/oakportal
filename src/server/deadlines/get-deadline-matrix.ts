import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deadlineRangeSchema } from "./schemas";
import { loadDeadlineRowsInRange } from "./load-deadline-rows-in-range";
import { groupDeadlineMatrix } from "./group-deadline-matrix";

// Matrix view: companies down, months across, with open and completed counts per cell.
export async function getDeadlineMatrix(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(deadlineRangeSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const { rows, truncated } = await loadDeadlineRowsInRange(ctx, args);
  return { ...groupDeadlineMatrix(rows), truncated };
}
