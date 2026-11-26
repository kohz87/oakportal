import "./load-test-env";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/mail/send-mail", () => ({ sendMail: vi.fn(async () => undefined) }));

import { sendMail } from "@/lib/mail/send-mail";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { loadSessionByToken } from "@/lib/auth/load-session-by-token";
import { revokeSession } from "@/lib/auth/revoke-session";
import { createSession } from "@/lib/auth/create-session";
import { verifySessionToken } from "@/lib/auth/session-token";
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

describe("sessions", () => {
  it("treats an expired session row as signed out", async () => {
    const { ws, user } = await setupMember();
    const token = await createSession({ userId: user.id, workspaceId: ws.id });
    expect(await loadSessionByToken(token)).not.toBeNull();
    const sid = await verifySessionToken(token);
    await db.session.update({ where: { id: sid! }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await loadSessionByToken(token)).toBeNull();
  }, TIMEOUT);

  it("returns null for a revoked session", async () => {
    const { ws, user } = await setupMember();
    const token = await createSession({ userId: user.id, workspaceId: ws.id });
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
