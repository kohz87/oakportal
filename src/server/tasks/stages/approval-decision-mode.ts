import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isStageApprover } from "./is-stage-approver";

export type ApprovalDecisionMode = "APPROVER" | "MANAGER" | "NONE";

// What this person may do on an Approval stage, for the task page: APPROVER (named, or nobody is named and they hold
// tasks:approve), MANAGER (someone else is named but they hold tasks:approve: "Decide as manager") or NONE.
export async function approvalDecisionMode(ctx: Ctx, stageId: string): Promise<ApprovalDecisionMode> {
  if (!(await hasPermission(ctx, "tasks", "update"))) return "NONE";
  const stage = await getScopedDb(ctx).taskStage.findFirst({ where: { id: stageId, actionType: "APPROVAL" }, select: { actionConfig: true } });
  if (!stage) return "NONE";
  const named = isStageApprover(ctx, stage.actionConfig);
  if (named === "YES") return "APPROVER";
  const canApprove = await hasPermission(ctx, "tasks", "approve");
  if (named === "UNNAMED") return canApprove ? "APPROVER" : "NONE";
  return canApprove ? "MANAGER" : "NONE";
}
