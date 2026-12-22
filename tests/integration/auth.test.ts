import "./load-test-env";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/mail/send-mail", () => ({ sendMail: vi.fn(async () => undefined) }));

vi.mock("@/lib/auth/hash-password", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth/hash-password")>();
  return { hashPassword: vi.fn(original.hashPassword) };
});

vi.mock("@/lib/audit/write-audit", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/audit/write-audit")>();
  return { writeAudit: vi.fn(original.writeAudit) };
});

import { argon2id } from "hash-wasm";
import { writeAudit } from "@/lib/audit/write-audit";
import { hashPassword } from "@/lib/auth/hash-password";
import { sendMail } from "@/lib/mail/send-mail";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { loadSessionByToken } from "@/lib/auth/load-session-by-token";
import { revokeSession } from "@/lib/auth/revoke-session";
import { createSession } from "@/lib/auth/create-session";
import { verifySessionToken } from "@/lib/auth/session-token";
import { GLOBAL_RESET_KEY, GLOBAL_SIGN_IN_KEY } from "@/lib/auth/rate-limit/limits";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { changePassword } from "@/server/auth/change-password";
import { GENERIC_SIGN_IN_ERROR, signIn } from "@/server/auth/sign-in";
import { signOut } from "@/server/auth/sign-out";
import { requestPasswordReset } from "@/server/auth/request-password-reset";
import { resetPassword } from "@/server/auth/reset-password";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const OLD_PASSWORD = "Old-Passphrase-42";
const NEW_PASSWORD = "Brand-New-Passphrase-99";
const TIMEOUT = 30_000;

// Global reset/sign-in limits count AuthAttempt rows from earlier runs; start each test clean (test DB only).
beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: [GLOBAL_SIGN_IN_KEY, GLOBAL_RESET_KEY] } } });
});

async function setupMember(options: { password?: string; mustChangePassword?: boolean } = {}) {
  const ws = await makeWorkspace("auth");
  const role = await makeRole(ws.id, [["companies", "READ"]]);
  const user = await makeUser({ password: options.password ?? OLD_PASSWORD, mustChangePassword: options.mustChangePassword });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, role, user };
}

describe("sign-in", () => {
  it("signs in, returns a token, sets lastLoginAt and writes a SIGN_IN audit entry", async () => {
    const { ws, user } = await setupMember();
    const result = await signIn({ email: user.email, password: OLD_PASSWORD });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.workspaceId).toBe(ws.id);
    const loaded = await loadSessionByToken(result.token);
    expect(loaded?.user.id).toBe(user.id);
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(fresh.lastLoginAt).not.toBeNull();
    const audit = await db.auditLog.findFirst({ where: { workspaceId: ws.id, action: "SIGN_IN" } });
    expect(audit?.actorName).toBe(user.name);
  }, TIMEOUT);

  it("returns the same generic error for wrong password, unknown email, disabled user and no membership", async () => {
    const { user } = await setupMember();
    const wrong = await signIn({ email: user.email, password: "Nope-Nope-Nope-1" });
    const unknown = await signIn({ email: "nobody-" + uniqueSuffix() + "@example.test", password: OLD_PASSWORD });
    const disabled = await makeUser({ password: OLD_PASSWORD, status: "DISABLED" });
    const disabledResult = await signIn({ email: disabled.email, password: OLD_PASSWORD });
    const noMembership = await makeUser({ password: OLD_PASSWORD });
    const noMembershipResult = await signIn({ email: noMembership.email, password: OLD_PASSWORD });
    expect(wrong).toEqual({ ok: false, error: GENERIC_SIGN_IN_ERROR });
    expect(unknown).toEqual(wrong);
    expect(disabledResult).toEqual(wrong);
    expect(noMembershipResult).toEqual(wrong);
  }, TIMEOUT);

  it("signs out by revoking the session", async () => {
    const { user } = await setupMember();
    const result = await signIn({ email: user.email, password: OLD_PASSWORD });
    if (!result.ok) throw new Error("sign-in failed in test setup");
    await signOut(result.token);
    expect(await loadSessionByToken(result.token)).toBeNull();
  }, TIMEOUT);
});

describe("argon2 accounts", () => {
  async function argon2Hash(password: string): Promise<string> {
    return argon2id({
      password,
      salt: new Uint8Array(16).fill(7),
      parallelism: 1,
      iterations: 2,
      memorySize: 1024,
      hashLength: 32,
      outputType: "encoded",
    });
  }

  it("signs in with an Argon2id hash, upgrades it to bcrypt and audits without secrets", async () => {
    const { user } = await setupMember();
    const oldHash = await argon2Hash(OLD_PASSWORD);
    expect(oldHash.startsWith("$argon2id$")).toBe(true);
    await db.user.update({ where: { id: user.id }, data: { passwordHash: oldHash } });
    expect((await signIn({ email: user.email, password: "Wrong-Passphrase-1" })).ok).toBe(false);
    // Tests hash cheaply (cost 4); this one checks the real cost the app uses.
    vi.stubEnv("OAKPORTAL_FULL_PASSWORD_COST", "1");
    try {
      expect((await signIn({ email: user.email, password: OLD_PASSWORD })).ok).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id }, omit: { passwordHash: false } });
    expect(fresh.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    const audit = await db.auditLog.findMany({ where: { resourceId: user.id, action: "PASSWORD_HASH_UPGRADED" } });
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit[0])).not.toContain(OLD_PASSWORD);
    expect(JSON.stringify(audit[0])).not.toContain("argon2id");
    expect((await signIn({ email: user.email, password: OLD_PASSWORD })).ok).toBe(true);
  }, TIMEOUT);

  it("lets change-password and reset-password work on an Argon2 account", async () => {
    const { ws, user } = await setupMember();
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await argon2Hash(OLD_PASSWORD) } });
    const ctx = await ctxForMembership(user.id, ws.id);
    if (!ctx) throw new Error("no ctx in test setup");
    await changePassword(ctx, { currentPassword: OLD_PASSWORD, newPassword: NEW_PASSWORD });
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id }, omit: { passwordHash: false } });
    expect(fresh.passwordHash).toMatch(/^\$2[aby]\$/);
    expect((await signIn({ email: user.email, password: NEW_PASSWORD })).ok).toBe(true);
  }, TIMEOUT);
});

describe("sessions", () => {
  it("treats an expired session row as signed out", async () => {
    const { ws, user } = await setupMember();
    const token = await createSession({ userId: user.id, workspaceId: ws.id, remember: false });
    expect(await loadSessionByToken(token)).not.toBeNull();
    const sid = await verifySessionToken(token);
    await db.session.update({ where: { id: sid! }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await loadSessionByToken(token)).toBeNull();
  }, TIMEOUT);

  it("returns null for a revoked session", async () => {
    const { ws, user } = await setupMember();
    const token = await createSession({ userId: user.id, workspaceId: ws.id, remember: false });
    await revokeSession((await verifySessionToken(token))!);
    expect(await loadSessionByToken(token)).toBeNull();
  }, TIMEOUT);
});

describe("password reset", () => {
  it("issues a single-use link that sets the new password and revokes existing sessions", async () => {
    const { user } = await setupMember();
    const before = await signIn({ email: user.email, password: OLD_PASSWORD });
    if (!before.ok) throw new Error("sign-in failed in test setup");

    vi.mocked(sendMail).mockClear();
    await expect(requestPasswordReset({ email: user.email })).resolves.toEqual({ ok: true });
    expect(sendMail).toHaveBeenCalledTimes(1);
    const text = vi.mocked(sendMail).mock.calls[0]![1].text;
    const token = /token=([A-Za-z0-9_-]+)/.exec(text)?.[1];
    expect(token).toBeTruthy();

    const stored = await db.passwordResetToken.findFirst({ where: { userId: user.id, usedAt: null } });
    expect(stored?.tokenHash).not.toBe(token);

    await resetPassword({ token, password: NEW_PASSWORD });
    expect(await loadSessionByToken(before.token)).toBeNull();
    expect((await signIn({ email: user.email, password: OLD_PASSWORD })).ok).toBe(false);
    expect((await signIn({ email: user.email, password: NEW_PASSWORD })).ok).toBe(true);
    await expect(resetPassword({ token, password: "Another-Passphrase-7" })).rejects.toBeInstanceOf(ValidationError);
  }, TIMEOUT);

  it("says nothing and sends nothing for an unknown email", async () => {
    vi.mocked(sendMail).mockClear();
    const result = await requestPasswordReset({ email: "nobody-" + uniqueSuffix() + "@example.test" });
    expect(result).toEqual({ ok: true });
    expect(sendMail).not.toHaveBeenCalled();
  }, TIMEOUT);

  it("rejects a password that breaks the rules", async () => {
    await expect(resetPassword({ token: "x".repeat(40), password: "short" })).rejects.toMatchObject({
      fieldErrors: { password: expect.any(Array) },
    });
  }, TIMEOUT);
});

describe("change password", () => {
  it("needs the current password, then clears mustChangePassword", async () => {
    const { ws, user } = await setupMember({ mustChangePassword: true });
    const ctx = await ctxForMembership(user.id, ws.id);
    if (!ctx) throw new Error("no ctx in test setup");
    await expect(
      changePassword(ctx, { currentPassword: "Wrong-Passphrase-1", newPassword: NEW_PASSWORD }),
    ).rejects.toMatchObject({ fieldErrors: { currentPassword: expect.any(Array) } });
    await changePassword(ctx, { currentPassword: OLD_PASSWORD, newPassword: NEW_PASSWORD });
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(fresh.mustChangePassword).toBe(false);
    expect((await signIn({ email: user.email, password: NEW_PASSWORD })).ok).toBe(true);
  }, TIMEOUT);

  it("rejects a new password that breaks the rules", async () => {
    const { ws, user } = await setupMember();
    const ctx = await ctxForMembership(user.id, ws.id);
    if (!ctx) throw new Error("no ctx in test setup");
    await expect(
      changePassword(ctx, { currentPassword: OLD_PASSWORD, newPassword: "alllowercase1" }),
    ).rejects.toMatchObject({ fieldErrors: { newPassword: expect.any(Array) } });
  }, TIMEOUT);
});

describe("auth hardening", () => {
  it("limits sign-in after 5 failures and shows a wait message", async () => {
    const { user } = await setupMember();
    for (let i = 0; i < 5; i++) {
      expect(await signIn({ email: user.email, password: "Nope-Nope-Nope-1" })).toEqual({ ok: false, error: GENERIC_SIGN_IN_ERROR });
    }
    const limited = await signIn({ email: user.email, password: OLD_PASSWORD });
    expect(limited).toMatchObject({ ok: false, error: GENERIC_SIGN_IN_ERROR });
    expect(limited.ok === false && limited.message).toMatch(/^Too many attempts\. Try again in \d+ minutes\.$/);
  }, TIMEOUT);

  it("does not hash the new password for a bad token", async () => {
    vi.mocked(hashPassword).mockClear();
    await expect(resetPassword({ token: "x".repeat(40), password: NEW_PASSWORD })).rejects.toBeInstanceOf(ValidationError);
    expect(hashPassword).not.toHaveBeenCalled();
  }, TIMEOUT);

  it("refuses a reset for a disabled user", async () => {
    const { user } = await setupMember();
    vi.mocked(sendMail).mockClear();
    await requestPasswordReset({ email: user.email });
    const token = /token=([A-Za-z0-9_-]+)/.exec(vi.mocked(sendMail).mock.calls[0]![1].text)?.[1];
    const before = await db.user.findUniqueOrThrow({ where: { id: user.id }, omit: { passwordHash: false } });
    await db.user.update({ where: { id: user.id }, data: { status: "DISABLED" } });
    await expect(resetPassword({ token, password: NEW_PASSWORD })).rejects.toBeInstanceOf(ValidationError);
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id }, omit: { passwordHash: false } });
    expect(fresh.passwordHash).toBe(before.passwordHash);
  }, TIMEOUT);

  it("records a failed sign-in in every workspace the person belongs to, so each Failed logins card counts it", async () => {
    const { ws, role, user } = await setupMember();
    const other = await makeWorkspace("auth-second");
    const otherRole = await makeRole(other.id, [["companies", "READ"]]);
    await makeMembership(user.id, other.id, otherRole.id);
    await signIn({ email: user.email, password: "Wrong-Secret-Value-2" });
    expect(role.id).not.toBe(otherRole.id);
    for (const id of [ws.id, other.id])
      expect(await db.auditLog.count({ where: { workspaceId: id, action: "SIGN_IN_FAILED" } })).toBe(1);
  }, TIMEOUT);

  it("writes no failed-sign-in row for a suspended membership or a suspended workspace", async () => {
    const { ws, user } = await setupMember();
    const held = await makeWorkspace("auth-suspended-member");
    const heldRole = await makeRole(held.id, [["companies", "READ"]]);
    await db.membership.create({ data: { userId: user.id, workspaceId: held.id, roleId: heldRole.id, status: "SUSPENDED" } });
    const off = await makeWorkspace("auth-suspended-ws");
    await db.workspace.update({ where: { id: off.id }, data: { status: "SUSPENDED" } });
    const offRole = await makeRole(off.id, [["companies", "READ"]]);
    await makeMembership(user.id, off.id, offRole.id);
    await signIn({ email: user.email, password: "Wrong-Secret-Value-3" });
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "SIGN_IN_FAILED" } })).toBe(1);
    for (const id of [held.id, off.id]) expect(await db.auditLog.count({ where: { workspaceId: id, action: "SIGN_IN_FAILED" } })).toBe(0);
  }, TIMEOUT);

  it("keeps the email out of every failed-sign-in row and names the actor Failed sign-in in each workspace", async () => {
    const { ws, user } = await setupMember();
    const other = await makeWorkspace("auth-second-row");
    const otherRole = await makeRole(other.id, [["companies", "READ"]]);
    await makeMembership(user.id, other.id, otherRole.id);
    await signIn({ email: user.email, password: "Wrong-Secret-Value-4", ip: "203.0.113.9" });
    for (const id of [ws.id, other.id]) {
      const row = await db.auditLog.findFirstOrThrow({ where: { workspaceId: id, action: "SIGN_IN_FAILED" } });
      expect(row.actorName).toBe("Failed sign-in");
      expect(row.actorId).toBeNull();
      expect(row.resourceId).toBe(user.id);
      expect(JSON.stringify(row)).not.toContain(user.email);
    }
  }, TIMEOUT);

  it("writes no audit row at all for an unknown email", async () => {
    // No audit write at all (the mock is this file's own), and no row with this sign-in's address mark in any workspace. A count of
    // every SIGN_IN_FAILED row would change when other test files run at the same time.
    vi.mocked(writeAudit).mockClear();
    const ip = "zz-unknown-" + uniqueSuffix();
    await signIn({ email: "nobody." + uniqueSuffix() + "@kopi.example", password: "Wrong-Secret-Value-5", ip });
    expect(writeAudit).not.toHaveBeenCalled();
    expect(await db.auditLog.count({ where: { ip } })).toBe(0);
  }, TIMEOUT);

  it("audits a failed sign-in, a reset request and a sign-out without the password", async () => {
    const { ws, user } = await setupMember();
    await signIn({ email: user.email, password: "Wrong-Secret-Value-1", ip: "203.0.113.7" });
    const failed = await db.auditLog.findFirst({ where: { workspaceId: ws.id, action: "SIGN_IN_FAILED" } });
    expect(failed?.resourceId).toBe(user.id);
    expect(failed?.ip).toBe("203.0.113.7");
    expect(failed?.actorType).toBe("SYSTEM");
    expect(failed?.actorId).toBeNull();
    expect(failed?.actorName).toBe("Failed sign-in");
    expect(failed?.summary).not.toContain("Wrong-Secret-Value-1");
    await requestPasswordReset({ email: user.email });
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "PASSWORD_RESET_REQUESTED" } })).toBe(1);
    const ok = await signIn({ email: user.email, password: OLD_PASSWORD });
    if (!ok.ok) throw new Error("sign-in failed in test setup");
    await signOut(ok.token, "203.0.113.8");
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "SIGN_OUT" } })).toBe(1);
    expect((await db.auditLog.findFirst({ where: { workspaceId: ws.id, action: "SIGN_OUT" } }))?.ip).toBe("203.0.113.8");
  }, TIMEOUT);
});
