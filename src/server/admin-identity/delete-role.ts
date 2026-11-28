// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertHoldsRoleGrants } from "./assert-holds-role-grants";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { loadRole } from "./load-role";
import { roleIdSchema } from "./schemas";

// Deletes a custom role with no people in it. Its grants go with it.
export async function deleteRole(ctx: Ctx, input: unknown): Promise<void> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(roleIdSchema, input);
  await requirePermission(ctx, "roles", "delete");
  await db.$transaction(async (tx) => {
    const role = await loadRole(tx, ctx.workspaceId, values.roleId);
    if (role.isSystem) throw new ValidationError("System roles cannot be deleted.");
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, role.id);
    const members = await tx.membership.count({ where: { roleId: role.id, workspaceId: ctx.workspaceId } });
    if (members > 0) throw new ConflictError("Move the people in this role to another role before deleting it.");
    await tx.role.delete({ where: { id: role.id } });
    await writeAudit(tx, ctx, {
      action: "ROLE_DELETED",
      resource: "roles",
      resourceId: role.id,
      summary: "Deleted role " + role.name,
      before: { name: role.name, description: role.description },
    });
  });
}
