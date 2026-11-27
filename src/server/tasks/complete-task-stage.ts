import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { completeStageSchema } from "./schemas";
import { completeTaskStageInTx } from "./complete-task-stage-in-tx";
import { proposeTaskChange } from "./propose-task-change";

// Completes a stage with its outcome, then follows any branch for that outcome. Stages a branch passes over
// that have not started are skipped. The task status is worked out again. An agent only proposes.
export async function completeTaskStage(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(completeStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  if (ctx.actor === "agent") {
    return proposeTaskChange(ctx, { op: "completeStage", ...data }, "Proposed completing a task stage");
  }
  return getScopedDb(ctx).$transaction((tx) => completeTaskStageInTx(tx, ctx, data));
}
