import type { FormStatus } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { listRoles } from "@/server/admin-identity/list-roles";

export type StageSettingOptions = {
  forms: { id: string; label: string; status: FormStatus; updatedAt: Date }[];
  variants: { id: string; label: string }[];
  members: { id: string; label: string }[];
  roles: { id: string; label: string }[];
};

// What the stage builder can pick: live forms, active services, members and roles. A list the person may not read is empty.
export async function loadStageSettingOptions(ctx: Ctx): Promise<StageSettingOptions> {
  await requirePermission(ctx, "pipelines", "update");
  const scoped = getScopedDb(ctx);
  const [canForms, canCatalog, canRoles] = await Promise.all([
    hasPermission(ctx, "forms", "read"),
    hasPermission(ctx, "catalog", "read"),
    hasPermission(ctx, "roles", "read"),
  ]);
  const forms = canForms ? await scoped.form.findMany({ where: { deletedAt: null }, orderBy: { title: "asc" }, select: { id: true, title: true, status: true, updatedAt: true } }) : [];
  const variants = canCatalog
    ? await scoped.serviceVariant.findMany({ where: { deletedAt: null, isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, familyId: true } })
    : [];
  const families = variants.length > 0
    ? await scoped.serviceFamily.findMany({ where: { id: { in: [...new Set(variants.map((variant) => variant.familyId))] } }, select: { id: true, name: true } })
    : [];
  const familyName = new Map(families.map((family) => [family.id, family.name]));
  const members = await listWorkspaceMembers(ctx);
  const roles = canRoles ? await listRoles(ctx) : [];
  return {
    forms: forms.map((form) => ({ id: form.id, label: form.title, status: form.status, updatedAt: form.updatedAt })),
    variants: variants.map((variant) => ({ id: variant.id, label: (familyName.get(variant.familyId) ?? "") + " · " + variant.name })),
    members: members.map((member) => ({ id: member.id, label: member.name })),
    roles: roles.map((role) => ({ id: role.id, label: role.name })),
  };
}
