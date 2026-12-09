// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { buildAddedMail } from "./build-added-mail";
import { deliverMail } from "./deliver-mail";
import type { InviteContext, InviteUserResult } from "./invite-context";
import { isUniqueViolation } from "./is-unique-violation";

// An email that already has an account: only the membership is added, and the person gets a notice without a link.
export async function inviteExistingUser(
  input: InviteContext & { userId: string; accountStatus: string },
): Promise<InviteUserResult> {
  const { ctx } = input;
  assertSignedInPerson(ctx);
  const already = await db.membership.findUnique({
    where: { userId_workspaceId: { userId: input.userId, workspaceId: ctx.workspaceId } },
    select: { userId: true },
  });
  if (already) throw new ConflictError("This person is already a member of this workspace.");
  if (input.accountStatus === "DISABLED") {
    throw new ConflictError("This account is suspended. Ask an administrator to reactivate it first.");
  }
  try {
    await db.$transaction(async (tx) => {
      await tx.membership.create({ data: { userId: input.userId, workspaceId: ctx.workspaceId, roleId: input.roleId } });
      await writeAudit(tx, ctx, {
        action: "USER_ADDED",
        resource: "users",
        resourceId: input.userId,
        summary: "Added " + input.email + " to this workspace as " + input.roleName,
        after: { roleId: input.roleId, roleName: input.roleName },
      });
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("This person is already a member of this workspace.");
    throw err;
  }
  const mail = buildAddedMail({ name: input.name, inviterName: input.inviterName, workspaceName: input.workspaceName });
  const delivery = await deliverMail(ctx, { to: [input.email], ...mail });
  return { userId: input.userId, emailSent: delivery === "sent", ...(delivery === "maybe_sent" ? { emailMaybeSent: true } : {}), addedExisting: true };
}
