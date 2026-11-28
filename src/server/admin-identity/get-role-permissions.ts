// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { buildPermissionMatrix, type MatrixRow } from "./build-permission-matrix";
import { loadRoleGrantKeys } from "./load-role-grant-keys";
import { ROLE_SUMMARY_SELECT, toRoleSummary, type RoleSummary } from "./role-summary";
import { roleIdSchema } from "./schemas";

export type RolePermissionsView = { role: RoleSummary; matrix: MatrixRow[] };

// One role with its matrix: a row per resource, a flag per action.
export async function getRolePermissions(ctx: Ctx, input: unknown): Promise<RolePermissionsView> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(roleIdSchema, input);
  await requirePermission(ctx, "roles", "read");
  const row = await db.role.findFirst({
    where: { id: values.roleId, workspaceId: ctx.workspaceId },
    select: ROLE_SUMMARY_SELECT,
  });
  if (!row) throw new NotFoundError("That role was not found in this workspace.");
  const granted = await loadRoleGrantKeys(ctx.workspaceId, values.roleId);
  return { role: toRoleSummary(row), matrix: buildPermissionMatrix(granted) };
}
