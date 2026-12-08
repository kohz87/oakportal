import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { listWorkspaceUsers } from "@/server/admin-identity/list-workspace-users";
import { unlinkMicrosoftAccount } from "@/server/admin-identity/unlink-microsoft-account";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const workspaces: string[] = [];

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("unlinking a Microsoft account", () => {
  it("forgets the stored account id, audits it without the id, and needs the permission that edits users", async () => {
    const ws = await makeWorkspace("ms-unlink");
    workspaces.push(ws.id);
    const adminRole = await makeRole(ws.id, [["users", "READ"], ["users", "UPDATE"]]);
    const readOnly = await makeRole(ws.id, [["users", "READ"]]);
    const admin = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(admin.id, ws.id, adminRole.id);
    const reader = await makeUser({ name: "Read Only" });
    await makeMembership(reader.id, ws.id, readOnly.id);
    const oid = randomUUID();
    const person = await makeUser({ name: "Alice Tan" });
    await db.user.update({ where: { id: person.id }, data: { microsoftOid: oid } });
    await makeMembership(person.id, ws.id, readOnly.id);

    expect((await listWorkspaceUsers(personCtx(admin.id, ws.id, adminRole.id))).find((row) => row.userId === person.id)?.microsoftLinked).toBe(true);
    await expect(unlinkMicrosoftAccount(personCtx(reader.id, ws.id, readOnly.id), { userId: person.id })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.user.findUniqueOrThrow({ where: { id: person.id } })).microsoftOid).toBe(oid);

    await unlinkMicrosoftAccount(personCtx(admin.id, ws.id, adminRole.id), { userId: person.id });
    expect((await db.user.findUniqueOrThrow({ where: { id: person.id } })).microsoftOid).toBeNull();
    const rows = await db.auditLog.findMany({ where: { workspaceId: ws.id, action: "MICROSOFT_ACCOUNT_UNLINKED", resourceId: person.id } });
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows[0]).includes(oid)).toBe(false);

    // Nothing stored: no change and no second audit row.
    await unlinkMicrosoftAccount(personCtx(admin.id, ws.id, adminRole.id), { userId: person.id });
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "MICROSOFT_ACCOUNT_UNLINKED", resourceId: person.id } })).toBe(1);
  }, 60_000);

  it("does not let a lower manager unlink someone whose role holds more than their own", async () => {
    const ws = await makeWorkspace("ms-unlink-role");
    workspaces.push(ws.id);
    const managerRole = await makeRole(ws.id, [["users", "READ"], ["users", "UPDATE"]]);
    const higherRole = await makeRole(ws.id, [["users", "READ"], ["users", "UPDATE"], ["companies", "READ"]]);
    const manager = await makeUser({ name: "Lower Manager" });
    await makeMembership(manager.id, ws.id, managerRole.id);
    const oid = randomUUID();
    const higher = await makeUser({ name: "Higher Person" });
    await db.user.update({ where: { id: higher.id }, data: { microsoftOid: oid } });
    await makeMembership(higher.id, ws.id, higherRole.id);
    await expect(unlinkMicrosoftAccount(personCtx(manager.id, ws.id, managerRole.id), { userId: higher.id })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.user.findUniqueOrThrow({ where: { id: higher.id } })).microsoftOid).toBe(oid);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "MICROSOFT_ACCOUNT_UNLINKED" } })).toBe(0);
  }, 60_000);
});
