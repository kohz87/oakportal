// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { assertRoleNameFree } from "./assert-role-name-free";
import { loadRole } from "./load-role";
import { renameRoleSchema } from "./schemas";

// Renames a custom role. System roles keep their seeded names.
export async function renameRole(ctx: Ctx, input: unknown): Promise<void> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(renameRoleSchema, input);
  await requirePermission(ctx, "roles", "update");
  await db.$transaction(async (tx) => {
    const role = await loadRole(tx, ctx.workspaceId, values.roleId);
    if (role.isSystem) throw new ValidationError("System roles cannot be renamed.");
    if (role.name === values.name) return;
    await assertRoleNameFree(tx, ctx.workspaceId, values.name, role.id);
    await tx.role.update({ where: { id: role.id }, data: { name: values.name } });
    await writeAudit(tx, ctx, {
      action: "ROLE_RENAMED",
      resource: "roles",
      resourceId: role.id,
      summary: "Renamed role " + role.name + " to " + values.name,
      before: { name: role.name },
      after: { name: values.name },
    });
  });
}
