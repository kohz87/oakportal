import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { PermissionAction } from "@/generated/prisma/client";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { db } from "@/lib/db/client";
import { listWorkspacesForUser } from "@/lib/workspace/list-workspaces-for-user";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { resetPassword } from "@/server/auth/reset-password";
import { signIn } from "@/server/auth/sign-in";
import { deactivateMember } from "@/server/admin-identity/deactivate-member";
import { inviteUser } from "@/server/admin-identity/invite-user";
import { listRoles } from "@/server/admin-identity/list-roles";
import { getRolePermissions } from "@/server/admin-identity/get-role-permissions";
import { listWorkspaceUsers } from "@/server/admin-identity/list-workspace-users";
import { reactivateMember } from "@/server/admin-identity/reactivate-member";
import { removeMember } from "@/server/admin-identity/remove-member";
import { setRolePermissions } from "@/server/admin-identity/set-role-permissions";
import { updateMemberRole } from "@/server/admin-identity/update-member-role";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const ACTIONS: PermissionAction[] = [
  PermissionAction.READ,
  PermissionAction.CREATE,
  PermissionAction.UPDATE,
  PermissionAction.DELETE,
  PermissionAction.APPROVE,
];
const ALL_GRANTS = PERMISSION_RESOURCES.flatMap((resource) => ACTIONS.map((action) => ({ resource, action })));
const NEW_PASSWORD = "Kopi-Lane-Passphrase-2026";
const workspaces: string[] = [];

// A workspace with the seeded-style system Admin role, which holds every grant.
async function makeAdminWorkspace(label: string) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const admin = await db.role.create({
    data: {
      workspaceId: ws.id,
      name: "Admin",
      description: "Full internal staff administration access",
      isSystem: true,
      permissions: { create: ALL_GRANTS },
    },
    select: { id: true },
  });
  return { workspaceId: ws.id, adminRoleId: admin.id };
}

// A made-up person with a password, in the workspace with the given role.
async function makeMember(workspaceId: string, roleId: string, name: string, withPassword = true) {
  const user = await makeUser({ name });
  if (!withPassword) await db.user.update({ where: { id: user.id }, data: { passwordHash: null } });
  await makeMembership(user.id, workspaceId, roleId);
  return user;
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("last-Admin and self-removal guards", () => {
  it("refuses to remove yourself", async () => {
    const ws = await makeAdminWorkspace("self");
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Mei Ling Tan");
    const ctx = personCtx(admin.id, ws.workspaceId, ws.adminRoleId);
    await expect(removeMember(ctx, { userId: admin.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(deactivateMember(ctx, { userId: admin.id })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.membership.count({ where: { userId: admin.id, workspaceId: ws.workspaceId } })).toBe(1);
  });

  it("keeps the last active Admin in place, whoever asks", async () => {
    const ws = await makeAdminWorkspace("last");
    const onlyAdmin = await makeMember(ws.workspaceId, ws.adminRoleId, "Arjun Nair");
    // A custom role that holds every grant, so the caller passes the permission checks; only the last-Admin rule can refuse.
    const everything = await db.role.create({
      data: { workspaceId: ws.workspaceId, name: "Operations lead", description: "Test", isSystem: false, permissions: { create: ALL_GRANTS } },
      select: { id: true },
    });
    const staff = await db.role.create({ data: { workspaceId: ws.workspaceId, name: "Clerk", description: "Test", isSystem: false }, select: { id: true } });
    const caller = await makeMember(ws.workspaceId, everything.id, "Wei Ting Ong");
    const callerCtx = () => personCtx(caller.id, ws.workspaceId, everything.id);
    await expect(deactivateMember(callerCtx(), { userId: onlyAdmin.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(updateMemberRole(callerCtx(), { userId: onlyAdmin.id, roleId: staff.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(removeMember(callerCtx(), { userId: onlyAdmin.id })).rejects.toBeInstanceOf(ConflictError);
    const row = await db.membership.findUnique({
      where: { userId_workspaceId: { userId: onlyAdmin.id, workspaceId: ws.workspaceId } },
      select: { roleId: true },
    });
    expect(row?.roleId).toBe(ws.adminRoleId);
    expect((await db.user.findUnique({ where: { id: onlyAdmin.id }, select: { status: true } }))?.status).toBe("ACTIVE");
  });

  it("lets a second Admin leave once another active Admin remains", async () => {
    const ws = await makeAdminWorkspace("two");
    const first = await makeMember(ws.workspaceId, ws.adminRoleId, "Priya Raman");
    const second = await makeMember(ws.workspaceId, ws.adminRoleId, "Kenneth Ang");
    await removeMember(personCtx(first.id, ws.workspaceId, ws.adminRoleId), { userId: second.id });
    expect(await db.membership.count({ where: { userId: second.id, workspaceId: ws.workspaceId } })).toBe(0);
  });
});

describe("permission matrix", () => {
  it("saves the diff, reads it back, and refuses system roles and grants the caller lacks", async () => {
    const ws = await makeAdminWorkspace("matrix");
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Sarah Ong");
    const custom = await db.role.create({ data: { workspaceId: ws.workspaceId, name: "Night desk", description: "Test", isSystem: false }, select: { id: true } });
    const adminCtx = () => personCtx(admin.id, ws.workspaceId, ws.adminRoleId);

    await expect(setRolePermissions(adminCtx(), { roleId: custom.id, grants: ["companies:READ", "forms:APPROVE"] })).resolves.toEqual({ changed: 2 });
    const view = await getRolePermissions(adminCtx(), { roleId: custom.id });
    expect(view.matrix.find((row) => row.resource === "companies")?.grants.READ).toBe(true);
    expect(view.matrix.find((row) => row.resource === "forms")?.grants.APPROVE).toBe(true);
    expect(view.matrix.find((row) => row.resource === "forms")?.grants.READ).toBe(false);

    await expect(setRolePermissions(adminCtx(), { roleId: custom.id, grants: ["companies:READ"] })).resolves.toEqual({ changed: 1 });
    expect(await db.rolePermission.count({ where: { roleId: custom.id } })).toBe(1);

    await expect(setRolePermissions(adminCtx(), { roleId: ws.adminRoleId, grants: [] })).rejects.toBeInstanceOf(ValidationError);
    await expect(setRolePermissions(adminCtx(), { roleId: custom.id, grants: ["nosuch:READ"] })).rejects.toBeInstanceOf(ValidationError);

    // An editor who can change roles but holds no companies grant cannot hand one out.
    const editor = await db.role.create({
      data: {
        workspaceId: ws.workspaceId,
        name: "Role editor",
        description: "Test",
        isSystem: false,
        permissions: { create: [{ resource: "roles", action: PermissionAction.READ }, { resource: "roles", action: PermissionAction.UPDATE }] },
      },
      select: { id: true },
    });
    const editorUser = await makeMember(ws.workspaceId, editor.id, "Elaine Ho");
    await expect(
      setRolePermissions(personCtx(editorUser.id, ws.workspaceId, editor.id), { roleId: custom.id, grants: ["companies:READ", "tasks:READ"] }),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("lists roles with member counts and marks system roles", async () => {
    const ws = await makeAdminWorkspace("list");
    await makeMember(ws.workspaceId, ws.adminRoleId, "Joyce Lee");
    const roles = await listRoles(personCtx((await makeMember(ws.workspaceId, ws.adminRoleId, "Grace Teo")).id, ws.workspaceId, ws.adminRoleId));
    const admin = roles.find((role) => role.name === "Admin");
    expect(admin).toMatchObject({ isSystem: true, memberCount: 2 });
  });
});

describe("inviting people", () => {
  it("creates the membership and a set-password mail in the outbox, and the link works once", async () => {
    const ws = await makeAdminWorkspace("invite");
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Mei Ling Tan");
    const staff = await db.role.create({ data: { workspaceId: ws.workspaceId, name: "Staff", description: "Test", isSystem: true }, select: { id: true } });
    const email = "invitee." + uniqueSuffix() + "@example.test";
    const result = await inviteUser(personCtx(admin.id, ws.workspaceId, ws.adminRoleId), {
      name: "Harbourline Desk",
      email: email.toUpperCase(),
      roleId: staff.id,
    });
    expect(result).toMatchObject({ emailSent: true, addedExisting: false });

    const member = await db.membership.findUnique({
      where: { userId_workspaceId: { userId: result.userId, workspaceId: ws.workspaceId } },
      select: { roleId: true },
    });
    expect(member?.roleId).toBe(staff.id);
    const account = await db.user.findUnique({ where: { id: result.userId }, select: { status: true, passwordHash: true } });
    expect(account?.status).toBe("ACTIVE");
    expect(account?.passwordHash).toBeNull();

    const mails = await db.outboxEmail.findMany({ where: { workspaceId: ws.workspaceId } });
    expect(mails).toHaveLength(1);
    expect(mails[0]!.to).toEqual([email]);
    const token = /token=([A-Za-z0-9_-]+)/.exec(mails[0]!.textBody)?.[1];
    expect(token).toBeTruthy();

    await resetPassword({ token: token!, password: NEW_PASSWORD });
    expect((await signIn({ email, password: NEW_PASSWORD })).ok).toBe(true);
    await expect(resetPassword({ token: token!, password: "Another-Passphrase-7" })).rejects.toBeInstanceOf(ValidationError);

    const users = await listWorkspaceUsers(personCtx(admin.id, ws.workspaceId, ws.adminRoleId));
    expect(users.find((user) => user.userId === result.userId)?.status).toBe("ACTIVE");
  });

  it("adds an existing account to this workspace without a link, and refuses a second membership", async () => {
    const ws = await makeAdminWorkspace("existing");
    const other = await makeWorkspace("existing-home");
    workspaces.push(other.id);
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Kenneth Ang");
    const outsider = await makeUserInWorkspace(other.id, "Hana Kim");
    const staff = await db.role.create({ data: { workspaceId: ws.workspaceId, name: "Clerk", description: "Test", isSystem: false }, select: { id: true } });
    const ctx = personCtx(admin.id, ws.workspaceId, ws.adminRoleId);
    const first = await inviteUser(ctx, { name: "Hana Kim", email: outsider.email, roleId: staff.id });
    expect(first).toMatchObject({ addedExisting: true, emailSent: true });
    expect(await db.passwordResetToken.count({ where: { userId: outsider.id } })).toBe(0);
    await expect(inviteUser(ctx, { name: "Hana Kim", email: outsider.email, roleId: staff.id })).rejects.toBeInstanceOf(ConflictError);
  });
});

async function makeUserInWorkspace(workspaceId: string, name: string) {
  const user = await makeUser({ name });
  const role = await db.role.create({ data: { workspaceId, name: "Home " + uniqueSuffix(), description: "Test", isSystem: false }, select: { id: true } });
  await makeMembership(user.id, workspaceId, role.id);
  return user;
}

describe("suspending people", () => {
  it("revokes their sessions here, and reactivation restores access", async () => {
    const ws = await makeAdminWorkspace("suspend");
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Nur Aisyah");
    const target = await makeMember(ws.workspaceId, ws.adminRoleId, "Marcus Lim");
    const session = await db.session.create({
      data: { userId: target.id, workspaceId: ws.workspaceId, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    const ctx = personCtx(admin.id, ws.workspaceId, ws.adminRoleId);

    await deactivateMember(ctx, { userId: target.id });
    const membership = { userId_workspaceId: { userId: target.id, workspaceId: ws.workspaceId } };
    expect((await db.membership.findUnique({ where: membership, select: { status: true } }))?.status).toBe("SUSPENDED");
    expect((await db.user.findUnique({ where: { id: target.id }, select: { status: true } }))?.status).toBe("ACTIVE");
    expect((await db.session.findUnique({ where: { id: session.id }, select: { revokedAt: true } }))?.revokedAt).not.toBeNull();
    expect(await ctxForMembership(target.id, ws.workspaceId)).toBeNull();
    expect(await listWorkspacesForUser(target.id)).toHaveLength(0);
    const suspended = (await listWorkspaceUsers(ctx)).find((user) => user.userId === target.id);
    expect(suspended?.status).toBe("SUSPENDED");

    await reactivateMember(ctx, { userId: target.id });
    expect((await db.membership.findUnique({ where: membership, select: { status: true } }))?.status).toBe("ACTIVE");
    expect(await ctxForMembership(target.id, ws.workspaceId)).not.toBeNull();
  });

  it("suspends in one workspace only and leaves the other workspace working", async () => {
    const ws = await makeAdminWorkspace("multi");
    const elsewhere = await makeWorkspace("multi-other");
    workspaces.push(elsewhere.id);
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Grace Teo");
    const target = await makeMember(ws.workspaceId, ws.adminRoleId, "Priya Raman");
    const otherRole = await db.role.create({ data: { workspaceId: elsewhere.id, name: "Other", description: "Test", isSystem: false }, select: { id: true } });
    await makeMembership(target.id, elsewhere.id, otherRole.id);
    await deactivateMember(personCtx(admin.id, ws.workspaceId, ws.adminRoleId), { userId: target.id });
    expect(await ctxForMembership(target.id, ws.workspaceId)).toBeNull();
    expect(await ctxForMembership(target.id, elsewhere.id)).not.toBeNull();
    expect((await listWorkspacesForUser(target.id)).map((option) => option.workspaceId)).toEqual([elsewhere.id]);
    expect((await db.user.findUnique({ where: { id: target.id }, select: { status: true } }))?.status).toBe("ACTIVE");
  });

  it("refuses to suspend the last Admin or yourself", async () => {
    const ws = await makeAdminWorkspace("lastadmin");
    const admin = await makeMember(ws.workspaceId, ws.adminRoleId, "Wei Jie Ong");
    const ctx = personCtx(admin.id, ws.workspaceId, ws.adminRoleId);
    await expect(deactivateMember(ctx, { userId: admin.id })).rejects.toBeInstanceOf(ConflictError);
  });
});
