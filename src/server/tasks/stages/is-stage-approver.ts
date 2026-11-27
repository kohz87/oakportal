import type { Ctx } from "@/lib/ctx/types";
import { readStageSetting } from "@/server/pipelines/read-stage-setting";

// Whether the person is the stage's approver: YES (named member, or holds the named role), NO (someone else is named),
// or UNNAMED (the stage names nobody, so the tasks:approve permission decides).
export function isStageApprover(ctx: Ctx, actionConfig: unknown): "YES" | "NO" | "UNNAMED" {
  const userId = readStageSetting(actionConfig, "approverUserId");
  const roleId = readStageSetting(actionConfig, "approverRoleId");
  if (!userId && !roleId) return "UNNAMED";
  if (userId && ctx.userId === userId) return "YES";
  if (roleId && ctx.roleId === roleId) return "YES";
  return "NO";
}
