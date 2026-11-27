import "./load-test-env";
import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { GLOBAL_RESET_KEY, GLOBAL_SIGN_IN_KEY } from "@/lib/auth/rate-limit/limits";
import { db } from "@/lib/db/client";
import { signIn } from "@/server/auth/sign-in";
import type { FirstAdminRequest } from "../../scripts/setup/lib/first-admin-types";
import { setupFirstAdmin } from "../../scripts/setup/lib/setup-first-admin";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeUser } from "./helpers/make-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

const PASSWORD = "Brand-New-Passphrase-99";
const TIMEOUT = 30_000;
const workspaceIds: string[] = [];
const userIds: string[] = [];

// Global sign-in limits count AuthAttempt rows from earlier runs; start each test clean (test DB only).
beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: [GLOBAL_SIGN_IN_KEY, GLOBAL_RESET_KEY] } } });
});

// Removes what each test wrote. The shared test database may hold other tests' users, so nothing else is touched.
afterEach(async () => {
  for (const id of workspaceIds.splice(0)) await deleteTestWorkspace(db, id);
  for (const id of userIds.splice(0)) await db.user.deleteMany({ where: { id } });
});

function freshRequest(overrides: Partial<FirstAdminRequest> = {}): FirstAdminRequest {
  const suffix = uniqueSuffix().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return {
    workspaceName: "Kopi Lane Holdings Test " + suffix,
    workspaceSlug: "test-setup-" + suffix,
    email: "Admin." + suffix + "@Setup-Test.example",
    name: "Mei Ling Tan",
    allowExisting: true,
    ...overrides,
  };
}

describe("create-first-admin", () => {
  it("refuses to run when users already exist, and writes nothing", async () => {
    const existing = await makeUser();
    userIds.push(existing.id);
    const request = freshRequest({ allowExisting: false });
    const passwordFor = async () => {
      throw new Error("passwordFor must not be called when the setup is refused");
    };
    await expect(setupFirstAdmin(db, request, passwordFor)).rejects.toThrow(/already has/);
    expect(await db.workspace.findUnique({ where: { slug: request.workspaceSlug } })).toBeNull();
    expect(await db.user.findUnique({ where: { email: request.email.toLowerCase() } })).toBeNull();
  }, TIMEOUT);

  it("creates a working Admin who can sign in, with the must-change flag and audit rows", async () => {
    const request = freshRequest();
    const result = await setupFirstAdmin(db, request, async () => ({ password: PASSWORD, generated: false }));
    workspaceIds.push(result.workspaceId);
    userIds.push(result.userId);
    expect(result.workspaceCreated).toBe(true);
    expect(result.userCreated).toBe(true);
    expect(result.generatedPassword).toBeNull();
    expect(result.mustChangePassword).toBe(true);

    const user = await db.user.findUniqueOrThrow({ where: { id: result.userId } });
    expect(user.email).toBe(request.email.toLowerCase());
    expect(user.mustChangePassword).toBe(true);
    expect(user.passwordHash).not.toBe(PASSWORD);

    const membership = await db.membership.findUniqueOrThrow({
      where: { userId_workspaceId: { userId: result.userId, workspaceId: result.workspaceId } },
      include: { role: { select: { name: true } } },
    });
    expect(membership.status).toBe("ACTIVE");
    expect(membership.role.name).toBe("Admin");
    expect(await db.rolePermission.count({ where: { roleId: membership.roleId } })).toBeGreaterThan(0);

    const audits = await db.auditLog.findMany({ where: { workspaceId: result.workspaceId, action: { startsWith: "SETUP_" } } });
    expect(audits.map((a) => a.action).sort()).toEqual(["SETUP_ADMIN_CREATED", "SETUP_WORKSPACE_CREATED"]);
    expect(JSON.stringify(audits)).not.toContain(PASSWORD);

    const signed = await signIn({ email: request.email, password: PASSWORD });
    expect(signed.ok).toBe(true);
    if (!signed.ok) return;
    expect(signed.workspaceId).toBe(result.workspaceId);
    expect(signed.mustChangePassword).toBe(true);
  }, TIMEOUT);

  it("only adds what is missing when run again with allow-existing", async () => {
    const request = freshRequest();
    const first = await setupFirstAdmin(db, request, async () => ({ password: PASSWORD, generated: false }));
    workspaceIds.push(first.workspaceId);
    userIds.push(first.userId);
    const second = await setupFirstAdmin(db, request, async () => {
      throw new Error("passwordFor must not be called for an existing account");
    });
    expect(second.nothingChanged).toBe(true);
    expect(second.userId).toBe(first.userId);
    expect(await db.workspace.count({ where: { slug: request.workspaceSlug } })).toBe(1);
  }, TIMEOUT);

  it("enforces the app's password rules before writing anything", async () => {
    const request = freshRequest();
    await expect(
      setupFirstAdmin(db, request, async () => ({ password: "short-pass", generated: false })),
    ).rejects.toThrow(/does not meet the rules/);
    expect(await db.workspace.findUnique({ where: { slug: request.workspaceSlug } })).toBeNull();
    expect(await db.user.findUnique({ where: { email: request.email.toLowerCase() } })).toBeNull();
  }, TIMEOUT);
});
