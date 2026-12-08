// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { buildInviteMail } from "./build-invite-mail";
import { buildSetPasswordLink } from "./build-set-password-link";
import { deliverMail } from "./deliver-mail";
import type { InviteContext, InviteUserResult } from "./invite-context";
import { isUniqueViolation } from "./is-unique-violation";
import { issueSetPasswordToken } from "./issue-set-password-token";

// A new email: an ACTIVE account with no password, the membership, and a set-password link in the same transaction.
export async function inviteNewUser(input: InviteContext): Promise<InviteUserResult> {
  const { ctx } = input;
  assertSignedInPerson(ctx);
  let created: { userId: string; token: string };
  try {
    created = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: input.email, name: input.name, status: "ACTIVE", passwordHash: null, mustChangePassword: false },
        select: { id: true },
      });
      await tx.membership.create({ data: { userId: user.id, workspaceId: ctx.workspaceId, roleId: input.roleId } });
      const token = await issueSetPasswordToken(tx, user.id);
      await writeAudit(tx, ctx, {
        action: "USER_INVITED",
        resource: "users",
        resourceId: user.id,
        summary: "Invited " + input.email + " as " + input.roleName,
        after: { roleId: input.roleId, roleName: input.roleName },
      });
      return { userId: user.id, token };
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("An account with that email was just created. Refresh and check the list.");
    throw err;
  }
  const mail = buildInviteMail({
    name: input.name,
    inviterName: input.inviterName,
    workspaceName: input.workspaceName,
    link: buildSetPasswordLink(created.token),
  });
  const delivery = await deliverMail(ctx, { to: [input.email], ...mail });
  return { userId: created.userId, emailSent: delivery === "sent", ...(delivery === "maybe_sent" ? { emailMaybeSent: true } : {}), addedExisting: false };
}
