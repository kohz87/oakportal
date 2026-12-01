import { writeAudit } from "@/lib/audit/write-audit";
import { createSession } from "@/lib/auth/create-session";
import { hashPassword } from "@/lib/auth/hash-password";
import { isArgon2Hash } from "@/lib/auth/password/is-argon2-hash";
import { verifyPassword } from "@/lib/auth/password/verify-password";
import { GLOBAL_SIGN_IN_KEY, SIGN_IN_GLOBAL, SIGN_IN_PER_ACCOUNT, signInKey } from "@/lib/auth/rate-limit/limits";
import { clearSignInAttempts } from "@/lib/auth/rate-limit/clear-sign-in-attempts";
import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";
import { releaseRateSlot } from "@/lib/auth/rate-limit/release-rate-slot";
import { takeRateSlot } from "@/lib/auth/rate-limit/take-rate-slot";
import { db } from "@/lib/db/client";
import { lastUsedCtx } from "@/lib/workspace/last-used-ctx";
import { getDummyHash } from "./dummy-hash";
import { normalizeEmail } from "./normalize-email";
import { recordSignInFailure } from "./record-sign-in-failure";
import { signInSchema } from "./schemas";
import { upgradePasswordHash } from "./upgrade-password-hash";

export const GENERIC_SIGN_IN_ERROR = "Email or password is incorrect.";

export type SignInInput = { email: string; password: string; ip?: string; userAgent?: string; remember?: boolean };

export type SignInResult =
  | { ok: true; token: string; userId: string; workspaceId: string; mustChangePassword: boolean }
  | { ok: false; error: string; message?: string };

// Every failure returns this same result, so the response does not show which check failed.
const FAILED: Extract<SignInResult, { ok: false }> = { ok: false, error: GENERIC_SIGN_IN_ERROR };

// The caller sets the cookie with setSessionCookie(token).
export async function signIn(input: SignInInput): Promise<SignInResult> {
  const parsed = signInSchema.safeParse({ email: input.email, password: input.password });
  if (!parsed.success) return FAILED;
  const email = normalizeEmail(parsed.data.email);
  // The account's slot is taken atomically before the password is checked, so a parallel burst cannot all pass.
  // A successful sign-in clears the account's slots (below); a failure keeps its slot.
  const tooMany = (windowMs: number) => ({
    ...FAILED,
    message: "Too many attempts. Try again in " + Math.ceil(windowMs / 60_000) + " minutes.",
  });
  // The global slot is taken the same way. It stays taken by a failure and is given back when the sign-in succeeds or the
  // account is already locked, so only failed password checks count against the global limit.
  const globalSlot = await takeRateSlot(GLOBAL_SIGN_IN_KEY, SIGN_IN_GLOBAL.limit, SIGN_IN_GLOBAL.windowMs);
  if (!globalSlot) return tooMany(SIGN_IN_GLOBAL.windowMs);
  if (!(await consumeRateLimit(signInKey(email), SIGN_IN_PER_ACCOUNT.limit, SIGN_IN_PER_ACCOUNT.windowMs))) {
    await releaseRateSlot(globalSlot);
    return tooMany(SIGN_IN_PER_ACCOUNT.windowMs);
  }
  // Any error from here on leaves the global slot taken, which is the safe side.
  const user = await db.user.findUnique({ where: { email }, omit: { passwordHash: false } });
  // A user without a password hash cannot sign in with a password; compare against the dummy hash anyway.
  const passwordHash = user?.passwordHash ?? (await getDummyHash());
  const passwordOk = (await verifyPassword(parsed.data.password, passwordHash)) && Boolean(user?.passwordHash);
  const ctx = user && passwordOk && user.status === "ACTIVE" ? await lastUsedCtx(user.id) : null;
  if (!user || !ctx) {
    await recordSignInFailure(email, user?.id ?? null, input.ip);
    return FAILED;
  }
  // Argon2 hashes (migrated from Oakcloud) are replaced by bcrypt once the password has been proven.
  const storedHash = user.passwordHash;
  const upgradedHash = storedHash && isArgon2Hash(storedHash) ? await hashPassword(parsed.data.password) : null;
  const token = await db.$transaction(async (tx) => {
    await clearSignInAttempts(tx, email);
    await tx.authAttempt.deleteMany({ where: { id: globalSlot } });
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const created = await createSession(
      { userId: user.id, workspaceId: ctx.workspaceId, ip: input.ip, userAgent: input.userAgent, remember: input.remember ?? false },
      tx,
    );
    if (storedHash && upgradedHash) await upgradePasswordHash(tx, { ...ctx, ip: input.ip }, user, storedHash, upgradedHash);
    await writeAudit(tx, { ...ctx, ip: input.ip }, {
      action: "SIGN_IN",
      resource: "users",
      resourceId: user.id,
      summary: user.name + " signed in",
    });
    return created;
  });
  return {
    ok: true,
    token,
    userId: user.id,
    workspaceId: ctx.workspaceId,
    mustChangePassword: user.mustChangePassword,
  };
}
