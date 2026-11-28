// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertHoldsRoleGrants } from "./assert-holds-role-grants";
import { assertSignedInPerson } from "./assert-signed-in-person";
import type { InviteUserResult } from "./invite-context";
import { inviteExistingUser } from "./invite-existing-user";
import { inviteNewUser } from "./invite-new-user";
import { loadRole } from "./load-role";
import { inviteUserSchema } from "./schemas";

export type { InviteUserResult } from "./invite-context";

// Invites a person by email. A new email gets an account and a set-password link; an existing account is only added here.
export async function inviteUser(ctx: Ctx, input: unknown): Promise<InviteUserResult> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(inviteUserSchema, input);
  await requirePermission(ctx, "users", "create");
  const role = await loadRole(db, ctx.workspaceId, values.roleId);
  await assertHoldsRoleGrants(ctx, ctx.workspaceId, role.id);
  const workspace = await db.workspace.findUnique({ where: { id: ctx.workspaceId }, select: { name: true } });
  if (!workspace) throw new NotFoundError("This workspace was not found.");
  const base = {
    ctx,
    name: values.name,
    email: values.email,
    roleId: role.id,
    roleName: role.name,
    workspaceName: workspace.name,
    inviterName: ctx.actorName ?? "A colleague",
  };
  const existing = await db.user.findUnique({
    where: { email: values.email },
    select: { id: true, name: true, status: true },
  });
  if (!existing) return inviteNewUser(base);
  return inviteExistingUser({ ...base, name: existing.name, userId: existing.id, accountStatus: existing.status });
}
