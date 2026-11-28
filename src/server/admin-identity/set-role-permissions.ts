// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertHoldsGrants } from "./assert-holds-grants";
import { assertHoldsRoleGrants } from "./assert-holds-role-grants";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { diffGrants } from "./diff-grants";
import { splitGrantKey } from "./split-grant-key";
import { isAdminRole } from "./is-admin-role";
import { loadRole } from "./load-role";
import { loadRoleGrantKeys } from "./load-role-grant-keys";
import { parseGrantKeys } from "./parse-grant-keys";
import { setRolePermissionsSchema } from "./schemas";

// Saves the whole matrix for a custom role. Only the difference is written, and the change is audited.
export async function setRolePermissions(ctx: Ctx, input: unknown): Promise<{ changed: number }> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(setRolePermissionsSchema, input);
  await requirePermission(ctx, "roles", "update");
  const wanted = parseGrantKeys(values.grants);
  return db.$transaction(async (tx) => {
    const role = await loadRole(tx, ctx.workspaceId, values.roleId);
    if (role.isSystem) {
      throw new ValidationError("System roles are fixed. Create a custom role to get different permissions.");
    }
    if (isAdminRole(role)) throw new ConflictError("The Admin role always keeps every permission.");
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, role.id);
    const current = await loadRoleGrantKeys(ctx.workspaceId, role.id);
    const diff = diffGrants(current, wanted);
    await assertHoldsGrants(ctx, diff.added);
    const changed = diff.added.length + diff.removed.length;
    if (changed === 0) return { changed: 0 };
    if (diff.removed.length > 0) {
      await tx.rolePermission.deleteMany({
        where: { roleId: role.id, OR: diff.removed.map((key) => splitGrantKey(key)) },
      });
    }
    if (diff.added.length > 0) {
      await tx.rolePermission.createMany({
        data: diff.added.map((key) => ({ roleId: role.id, ...splitGrantKey(key) })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "PERMISSIONS_CHANGED",
      resource: "roles",
      resourceId: role.id,
      summary: "Changed permissions of " + role.name + ": " + diff.added.length + " added, " + diff.removed.length + " removed",
      before: { removed: diff.removed },
      after: { added: diff.added },
    });
    return { changed };
  });
}
