import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The people actions: inviteUserAction and removeMemberAction. A person with users:create or users:delete does the
// change; a clerk with no people permission is refused and nothing changes.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { inviteUserAction } from "@/app/(staff)/setup/users/actions/invite-user-action";
import { removeMemberAction } from "@/app/(staff)/setup/users/actions/remove-member-action";

const workspaces: string[] = [];
let ops: Ctx;
let clerk: Ctx;
let deskRoleId: string;
const none = {} as never;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("action-users");
  workspaces.push(ws.id);
  const opsRole = await makeRole(ws.id, [["users", "READ"], ["users", "CREATE"], ["users", "DELETE"], ["vault", "READ"]]);
  const clerkRole = await makeRole(ws.id, [["vault", "READ"]]);
  const deskRole = await makeRole(ws.id, [["vault", "READ"]]);
  const opsUser = await makeUser({ name: "Arjun Nair" });
  const clerkUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(opsUser.id, ws.id, opsRole.id);
  await makeMembership(clerkUser.id, ws.id, clerkRole.id);
  ops = personCtx(opsUser.id, ws.id, opsRole.id);
  clerk = personCtx(clerkUser.id, ws.id, clerkRole.id);
  deskRoleId = deskRole.id;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("inviteUserAction", () => {
  it("refuses a clerk and creates no account", async () => {
    const email = "clerk.invite." + uniqueSuffix() + "@kopi.example";
    mocks.requireCtx.mockResolvedValue(clerk);
    const result = await inviteUserAction(none, form({ name: "Hana Kim", email, roleId: deskRoleId }));
    expect(result.ok).toBe(false);
    expect(await db.user.count({ where: { email } })).toBe(0);
  });

  it("needs a role to be chosen: an empty or unknown role creates no account", async () => {
    mocks.requireCtx.mockResolvedValue(ops);
    for (const roleId of ["", "no-such-role-id"]) {
      const email = "no.role." + uniqueSuffix() + "@kopi.example";
      const result = await inviteUserAction(none, form({ name: "Hana Kim", email, roleId }));
      expect(result.ok).toBe(false);
      expect(await db.user.count({ where: { email } })).toBe(0);
    }
  });

  it("invites a new person for a person with users:create", async () => {
    const email = "hana.kim." + uniqueSuffix() + "@kopi.example";
    mocks.requireCtx.mockResolvedValue(ops);
    const result = await inviteUserAction(none, form({ name: "Hana Kim", email, roleId: deskRoleId }));
    expect(result).toEqual({ ok: true, emailSent: true });
    expect(await db.user.count({ where: { email } })).toBe(1);
  });
});

describe("removeMemberAction", () => {
  it("refuses a clerk and keeps the membership", async () => {
    const member = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(member.id, ops.workspaceId, deskRoleId);
    mocks.requireCtx.mockResolvedValue(clerk);
    const result = await removeMemberAction(none, form({ userId: member.id }));
    expect(result.ok).toBe(false);
    expect(await db.membership.count({ where: { userId: member.id, workspaceId: ops.workspaceId } })).toBe(1);
  });

  it("removes the membership for a person with users:delete", async () => {
    const member = await makeUser({ name: "Ravi Kumar" });
    await makeMembership(member.id, ops.workspaceId, deskRoleId);
    mocks.requireCtx.mockResolvedValue(ops);
    expect(await removeMemberAction(none, form({ userId: member.id }))).toEqual({ ok: true });
    expect(await db.membership.count({ where: { userId: member.id, workspaceId: ops.workspaceId } })).toBe(0);
  });

  it("refuses a caller with no session", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const result = await removeMemberAction(none, form({ userId: "missing-user" }));
    expect(result).toMatchObject({ ok: false, error: "Sign in to continue." });
  });
});
