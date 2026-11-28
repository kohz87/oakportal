import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { memberHasPermission } from "@/lib/permissions/member-has-permission";
import { roleHasPermission } from "@/lib/permissions/role-has-permission";
import { isWorkspaceMember } from "@/lib/workspace/is-workspace-member";
import { isWorkspaceRole } from "@/lib/workspace/is-workspace-role";
import { findMissingStageSettings } from "./find-missing-stage-settings";
import { readStageSetting } from "./read-stage-setting";
import type { ScopedTx } from "@/lib/db/scoped-types";

type StageToCheck = { name: string; actionType: string; actionConfig: unknown; isRequired?: boolean };

// Publishing checks what the new stage types need. A chip adds a bare stage, so settings are optional while drafting, but a
// published stage must have them, and the form, service, member and role it names must exist in this workspace. The form
// must be published and the service active, as they must be when the task runs. An Approval stage is always required, and
// the approver it names (a member or a role) must hold tasks:update, or nobody could record the decision.
export async function assertStageSettingsReady(ctx: Ctx, tx: ScopedTx, stages: readonly StageToCheck[]): Promise<void> {
  const errors = stages.flatMap((stage) => findMissingStageSettings(stage.actionType, stage.actionConfig).map((message) => stage.name + ": " + message));
  for (const stage of stages) {
    const formId = readStageSetting(stage.actionConfig, "formId");
    const variantId = readStageSetting(stage.actionConfig, "serviceVariantId");
    const userId = readStageSetting(stage.actionConfig, "approverUserId");
    const roleId = readStageSetting(stage.actionConfig, "approverRoleId");
    if (stage.actionType === "APPROVAL" && stage.isRequired === false) errors.push(stage.name + ": an Approval stage is always required. Switch Required on.");
    if (formId) {
      const form = await tx.form.findFirst({ where: { id: formId, deletedAt: null }, select: { status: true } });
      if (!form) errors.push(stage.name + ": the chosen form was not found.");
      else if (form.status !== "PUBLISHED") errors.push(stage.name + ": the chosen form is not published.");
    }
    if (variantId && !(await tx.serviceVariant.findFirst({ where: { id: variantId, deletedAt: null, isActive: true }, select: { id: true } }))) {
      errors.push(stage.name + ": the chosen service was not found or is not active.");
    }
    if (userId) {
      if (!(await isWorkspaceMember(ctx, userId))) errors.push(stage.name + ": the approver is not a member of this workspace.");
      else if (!(await memberHasPermission(ctx.workspaceId, userId, "tasks", "update"))) errors.push(stage.name + ": the approver cannot update tasks, so could not record a decision. Change their role or choose someone else.");
    }
    if (roleId) {
      if (!(await isWorkspaceRole(ctx, roleId))) errors.push(stage.name + ": the approver role was not found.");
      else if (!(await roleHasPermission(ctx.workspaceId, roleId, "tasks", "update"))) errors.push(stage.name + ": the approver role cannot update tasks, so nobody in it could record a decision.");
    }
  }
  if (errors.length > 0) throw new ValidationError("Some stages are not set up yet.", { stages: errors });
}
