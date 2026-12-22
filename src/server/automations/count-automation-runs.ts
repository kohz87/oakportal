import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadAutomation } from "./load-automation";
import { runsListSchema } from "./schemas";
import { runsWhere } from "./runs-where";

// How many runs listAutomationRuns would list for the same filters, over all pages. Reads only.
export async function countAutomationRuns(ctx: Ctx, input: unknown): Promise<number> {
  await requirePermission(ctx, "automations", "read");
  const args = parseOrThrow(runsListSchema, input);
  await loadAutomation(ctx, args.automationId, { includeArchived: true });
  return getScopedDb(ctx).automationRun.count({ where: runsWhere(args) });
}
