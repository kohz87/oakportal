import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { emptyInputSchema } from "./schemas";
import { sgToday } from "@/lib/deadlines/sg-today";

// Open deadlines due before today (Singapore). Feeds the dock badge.
export async function countOverdueDeadlines(ctx: Ctx, input: unknown = {}) {
  parseOrThrow(emptyInputSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  return getScopedDb(ctx).deadlineOccurrence.count({
    where: { status: "OPEN", operativeDueDate: { lt: sgToday() }, company: { deletedAt: null } },
  });
}
