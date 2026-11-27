import type { PrismaClient } from "../../../src/generated/prisma/client";
import { normalizeEmail } from "../../../src/server/auth/normalize-email";
import { assertSetupAllowed } from "./assert-setup-allowed";
import { countIdentityRows } from "./count-identity-rows";
import { createAdminMembership } from "./create-admin-membership";
import { createAdminUser } from "./create-admin-user";
import { createWorkspace } from "./create-workspace";
import { ensureAdminRole } from "./ensure-admin-role";
import type { AdminPassword, FirstAdminRequest, FirstAdminResult } from "./first-admin-types";
import { findUserByEmail } from "./find-user-by-email";
import { findWorkspaceBySlug } from "./find-workspace-by-slug";
import { hasMembership } from "./has-membership";
import { preparePassword } from "./prepare-password";
import { writeSetupAudit } from "./write-setup-audit";

// Creates the workspace, its system roles and the first Admin, or with allowExisting only what is missing.
// Nothing is written until the password has passed the app's rules. passwordFor is called only when a new account is made.
export async function setupFirstAdmin(
  db: PrismaClient,
  request: FirstAdminRequest,
  passwordFor: () => Promise<AdminPassword>,
): Promise<FirstAdminResult> {
  const email = normalizeEmail(request.email);
  assertSetupAllowed(await countIdentityRows(db), request.allowExisting);
  const workspace = await findWorkspaceBySlug(db, request.workspaceSlug);
  const existingUser = await findUserByEmail(db, email);
  if (existingUser && workspace && (await hasMembership(db, existingUser.id, workspace.id))) {
    return {
      workspaceId: workspace.id,
      workspaceSlug: request.workspaceSlug,
      workspaceCreated: false,
      userId: existingUser.id,
      userCreated: false,
      membershipCreated: false,
      mustChangePassword: existingUser.mustChangePassword,
      generatedPassword: null,
      nothingChanged: true,
    };
  }
  const fresh = existingUser ? null : await preparePassword(passwordFor);
  const workspaceId = workspace ? workspace.id : await createWorkspace(db, request.workspaceName, request.workspaceSlug);
  const roleId = await ensureAdminRole(db, workspaceId, request.workspaceSlug);
  return db.$transaction(async (tx) => {
    let userId: string;
    if (existingUser) userId = existingUser.id;
    else if (fresh) userId = await createAdminUser(tx, { email, name: request.name, passwordHash: fresh.passwordHash });
    else throw new Error("Internal error: no password was prepared for the new Admin.");
    await createAdminMembership(tx, { userId, workspaceId, roleId });
    if (!workspace) {
      await writeSetupAudit(tx, {
        workspaceId,
        action: "SETUP_WORKSPACE_CREATED",
        resource: "workspace",
        resourceId: workspaceId,
        summary: "Workspace " + request.workspaceSlug + " created by the first-admin setup",
      });
    }
    await writeSetupAudit(tx, {
      workspaceId,
      action: existingUser ? "SETUP_ADMIN_LINKED" : "SETUP_ADMIN_CREATED",
      resource: "users",
      resourceId: userId,
      summary: email + " given the Admin role in " + request.workspaceSlug + " by the first-admin setup",
      after: { roleName: "Admin" },
    });
    return {
      workspaceId,
      workspaceSlug: request.workspaceSlug,
      workspaceCreated: !workspace,
      userId,
      userCreated: !existingUser,
      membershipCreated: true,
      mustChangePassword: existingUser ? existingUser.mustChangePassword : true,
      generatedPassword: fresh ? fresh.generatedPassword : null,
      nothingChanged: false,
    };
  });
}
