// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { assertRoleNameFree } from "./assert-role-name-free";
import { createRoleSchema } from "./schemas";

// A custom role starts with no permissions; the matrix is saved separately.
export async function createRole(ctx: Ctx, input: unknown): Promise<{ roleId: string }> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(createRoleSchema, input);
  await requirePermission(ctx, "roles", "create");
  return db.$transaction(async (tx) => {
    await assertRoleNameFree(tx, ctx.workspaceId, values.name);
    const created = await tx.role.create({
      data: { workspaceId: ctx.workspaceId, name: values.name, description: values.description, isSystem: false },
      select: { id: true },
    });
    await writeAudit(tx, ctx, {
      action: "ROLE_CREATED",
      resource: "roles",
      resourceId: created.id,
      summary: "Created role " + values.name,
      after: { name: values.name, description: values.description },
    });
    return { roleId: created.id };
  });
}
