import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { createRole } from "@/server/admin-identity/create-role";
import { deleteRole } from "@/server/admin-identity/delete-role";
import { renameRole } from "@/server/admin-identity/rename-role";
import { setRolePermissions } from "@/server/admin-identity/set-role-permissions";
import { updateMemberRole } from "@/server/admin-identity/update-member-role";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createRoleAction } from "@/app/(staff)/setup/roles/actions/create-role-action";
import { deleteRoleAction } from "@/app/(staff)/setup/roles/actions/delete-role-action";
import { renameRoleAction } from "@/app/(staff)/setup/roles/actions/rename-role-action";

// Role management with real rows. "ops" may manage roles and people but holds only part of the permission set,
// so the grant-holding rule is exercised; "clerk" holds read access and nothing about roles or people.
let workspaceId: string;
let ops: Ctx;
let clerk: Ctx;
let clerkRoleId: string;
let deskRoleId: string;
let memberId: string;
const partnerGrants: [string, "READ"][] = [["backup", "READ"]];
let partnerRoleId: string;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

// A custom role with no people in it, under a unique name.
function freshRole(grants: [string, "READ" | "CREATE" | "UPDATE" | "DELETE"][] = []) {
  return makeRole(workspaceId, grants).then((role) => role.id);
}

beforeAll(async () => {
  const ws = await makeWorkspace("roles-admin");
  workspaceId = ws.id;
  const opsRole = await makeRole(workspaceId, [
    ["roles", "READ"], ["roles", "CREATE"], ["roles", "UPDATE"], ["roles", "DELETE"],
    ["users", "READ"], ["users", "UPDATE"], ["vault", "READ"], ["vault", "CREATE"],
  ]);
  const clerkRole = await makeRole(workspaceId, [["vault", "READ"]]);
  const deskRole = await makeRole(workspaceId, [["vault", "READ"]]);
  const partnerRole = await makeRole(workspaceId, partnerGrants);
  const opsUser = await makeUser({ name: "Arjun Nair" });
  const clerkUser = await makeUser({ name: "Wei Ting Ong" });
  const member = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(opsUser.id, workspaceId, opsRole.id);
  await makeMembership(clerkUser.id, workspaceId, clerkRole.id);
  await makeMembership(member.id, workspaceId, deskRole.id);
  ops = personCtx(opsUser.id, workspaceId, opsRole.id);
  clerk = personCtx(clerkUser.id, workspaceId, clerkRole.id);
  clerkRoleId = clerkRole.id;
  deskRoleId = deskRole.id;
  partnerRoleId = partnerRole.id;
  memberId = member.id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

describe("creating a role", () => {
  it("refuses a caller without roles:create and writes nothing", async () => {
    const name = "Blocked " + uniqueSuffix();
    await expect(createRole(clerk, { name, description: "" })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.role.count({ where: { workspaceId, name } })).toBe(0);
  });

  it("creates an empty custom role and audits it", async () => {
    const name = "Bookkeeper " + uniqueSuffix();
    const { roleId } = await createRole(ops, { name, description: "Keeps the ledgers" });
    const row = await db.role.findUniqueOrThrow({ where: { id: roleId }, include: { permissions: true } });
    expect(row.name).toBe(name);
    expect(row.isSystem).toBe(false);
    expect(row.permissions).toHaveLength(0);
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "ROLE_CREATED", resourceId: roleId } });
    expect(audit).not.toBeNull();
  });

  it("refuses a name that another role in the workspace already uses", async () => {
    const name = "Duplicate " + uniqueSuffix();
    await createRole(ops, { name, description: "" });
    await expect(createRole(ops, { name, description: "" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("createRoleAction returns a form error without the permission and the new role id with it", async () => {
    mocks.requireCtx.mockResolvedValueOnce(clerk);
    const refused = await createRoleAction(null, form({ name: "Refused " + uniqueSuffix(), description: "" }));
    expect(refused.ok).toBe(false);
    expect(refused.ok ? "" : refused.error).toContain("permission");

    mocks.requireCtx.mockResolvedValueOnce(ops);
    const name = "Action made " + uniqueSuffix();
    const done = await createRoleAction(null, form({ name, description: "" }));
    expect(done.ok).toBe(true);
    if (done.ok) expect(await db.role.count({ where: { id: (done as { roleId: string }).roleId, name } })).toBe(1);
  });
});

describe("renaming a role", () => {
  it("refuses a caller without roles:update and leaves the name alone", async () => {
    const roleId = await freshRole();
    const before = await db.role.findUniqueOrThrow({ where: { id: roleId } });
    await expect(renameRole(clerk, { roleId, name: "Clerk renamed" })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.role.findUniqueOrThrow({ where: { id: roleId } })).name).toBe(before.name);
  });

  it("renames a custom role and audits the old and new names", async () => {
    const roleId = await freshRole();
    const newName = "Renamed " + uniqueSuffix();
    await renameRole(ops, { roleId, name: newName });
    expect((await db.role.findUniqueOrThrow({ where: { id: roleId } })).name).toBe(newName);
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "ROLE_RENAMED", resourceId: roleId } });
    expect(audit?.summary).toContain(newName);
  });

  it("refuses to rename a system role", async () => {
    const system = await db.role.create({
      data: { workspaceId, name: "System " + uniqueSuffix(), description: "Seeded", isSystem: true },
    });
    await expect(renameRole(ops, { roleId: system.id, name: "Anything else" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("renameRoleAction refuses a clerk and renames for ops", async () => {
    const roleId = await freshRole();
    mocks.requireCtx.mockResolvedValueOnce(clerk);
    const refused = await renameRoleAction(null, form({ roleId, name: "Nope " + uniqueSuffix() }));
    expect(refused.ok).toBe(false);

    mocks.requireCtx.mockResolvedValueOnce(ops);
    const newName = "Via action " + uniqueSuffix();
    expect(await renameRoleAction(null, form({ roleId, name: newName }))).toEqual({ ok: true });
    expect((await db.role.findUniqueOrThrow({ where: { id: roleId } })).name).toBe(newName);
  });
});

describe("deleting a role", () => {
  it("refuses a caller without roles:delete and keeps the role", async () => {
    const roleId = await freshRole();
    await expect(deleteRole(clerk, { roleId })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.role.count({ where: { id: roleId } })).toBe(1);
  });

  it("refuses to delete a role that holds a permission the caller does not", async () => {
    await expect(deleteRole(ops, { roleId: partnerRoleId })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.role.count({ where: { id: partnerRoleId } })).toBe(1);
  });

  it("refuses to delete a role that still has people in it", async () => {
    await expect(deleteRole(ops, { roleId: deskRoleId })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.role.count({ where: { id: deskRoleId } })).toBe(1);
  });

  it("refuses to delete a system role", async () => {
    const system = await db.role.create({
      data: { workspaceId, name: "Seeded " + uniqueSuffix(), description: "Seeded", isSystem: true },
    });
    await expect(deleteRole(ops, { roleId: system.id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes an empty custom role and audits it", async () => {
    const roleId = await freshRole([["vault", "READ"]]);
    await deleteRole(ops, { roleId });
    expect(await db.role.count({ where: { id: roleId } })).toBe(0);
    expect(await db.rolePermission.count({ where: { roleId } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId, action: "ROLE_DELETED", resourceId: roleId } })).toBe(1);
  });

  it("deleteRoleAction refuses a clerk and deletes for ops", async () => {
    const roleId = await freshRole();
    mocks.requireCtx.mockResolvedValueOnce(clerk);
    expect((await deleteRoleAction(null, form({ roleId }))).ok).toBe(false);
    expect(await db.role.count({ where: { id: roleId } })).toBe(1);

    mocks.requireCtx.mockResolvedValueOnce(ops);
    expect(await deleteRoleAction(null, form({ roleId }))).toEqual({ ok: true });
    expect(await db.role.count({ where: { id: roleId } })).toBe(0);
  });
});

describe("assigning a role to a person", () => {
  it("refuses a caller without users:update", async () => {
    await expect(updateMemberRole(clerk, { userId: memberId, roleId: clerkRoleId })).rejects.toBeInstanceOf(PermissionError);
    const row = await db.membership.findUniqueOrThrow({ where: { userId_workspaceId: { userId: memberId, workspaceId } } });
    expect(row.roleId).toBe(deskRoleId);
  });

  it("refuses to move someone into a role that holds permissions the caller does not", async () => {
    await expect(updateMemberRole(ops, { userId: memberId, roleId: partnerRoleId })).rejects.toBeInstanceOf(PermissionError);
    const row = await db.membership.findUniqueOrThrow({ where: { userId_workspaceId: { userId: memberId, workspaceId } } });
    expect(row.roleId).toBe(deskRoleId);
  });

  it("moves a person to a role the caller holds, and audits the change", async () => {
    expect(await updateMemberRole(ops, { userId: memberId, roleId: clerkRoleId })).toEqual({ changed: true });
    const row = await db.membership.findUniqueOrThrow({ where: { userId_workspaceId: { userId: memberId, workspaceId } } });
    expect(row.roleId).toBe(clerkRoleId);
    expect(await db.auditLog.count({ where: { workspaceId, action: "ROLE_CHANGED", resourceId: memberId } })).toBe(1);
    expect(await updateMemberRole(ops, { userId: memberId, roleId: clerkRoleId })).toEqual({ changed: false });
  });
});

describe("editing a role's permissions", () => {
  it("refuses a caller without roles:update", async () => {
    const roleId = await freshRole([["vault", "READ"]]);
    await expect(setRolePermissions(clerk, { roleId, grants: ["vault:READ", "vault:CREATE"] })).rejects.toBeInstanceOf(
      PermissionError,
    );
    expect(await db.rolePermission.count({ where: { roleId } })).toBe(1);
  });

  it("refuses to add a permission the caller does not hold", async () => {
    const roleId = await freshRole([["vault", "READ"]]);
    await expect(
      setRolePermissions(ops, { roleId, grants: ["vault:READ", "backup:READ"] }),
    ).rejects.toBeInstanceOf(PermissionError);
    expect(await db.rolePermission.count({ where: { roleId } })).toBe(1);
  });

  it("saves the matrix for a custom role the caller can grant", async () => {
    const roleId = await freshRole([["vault", "READ"]]);
    expect(await setRolePermissions(ops, { roleId, grants: ["vault:READ", "vault:CREATE"] })).toEqual({ changed: 1 });
    const keys = await db.rolePermission.findMany({ where: { roleId }, select: { resource: true, action: true } });
    expect(keys.map((k) => k.resource + ":" + k.action).sort()).toEqual(["vault:CREATE", "vault:READ"]);
  });
});
