import { writeAudit } from "@/lib/audit/write-audit";
import { hashPassword } from "@/lib/auth/hash-password";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";
import { countRecentAttempts } from "@/lib/auth/rate-limit/count-recent-attempts";
import { RESET_SUBMIT_PER_IP, RESET_SUBMIT_PER_TOKEN, resetSubmitKey } from "@/lib/auth/rate-limit/limits";
import { revokeUserSessions } from "@/lib/auth/revoke-user-sessions";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { firstActiveCtx } from "@/lib/workspace/first-active-ctx";
import { assertPasswordNotReused } from "./assert-password-not-reused";
import { clearSignInAttempts } from "@/lib/auth/rate-limit/clear-sign-in-attempts";
import { burnResetToken } from "./burn-reset-token";
import { normalizeEmail } from "./normalize-email";
import { recordPasswordHistory } from "./record-password-history";
import { resetPasswordSchema } from "./schemas";

const INVALID_LINK = "This reset link is invalid or has expired.";

// Throws ValidationError for a bad password or a token that is unknown, used, or expired.
// Tries are limited per link (five, then the link is used up) and per client address (ip, when known), before any password hashing.
export async function resetPassword(input: unknown, options: { ip?: string } = {}): Promise<void> {
  const { token, password } = parseOrThrow(resetPasswordSchema, input);
  const now = new Date();
  const invalid = () => new ValidationError(INVALID_LINK, { token: ["Request a new reset link."] });
  if (options.ip && !(await consumeRateLimit(resetSubmitKey("ip", options.ip), RESET_SUBMIT_PER_IP.limit, RESET_SUBMIT_PER_IP.windowMs))) {
    throw new ValidationError("Too many attempts. Try again in a few minutes.");
  }

  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    select: { id: true, userId: true, usedAt: true, expiresAt: true },
  });
  if (!row || row.usedAt !== null || row.expiresAt <= now) throw invalid();
  const owner = await db.user.findUnique({ where: { id: row.userId }, select: { status: true } });
  if (owner?.status !== "ACTIVE") throw invalid();
  const ctx = await firstActiveCtx(row.userId);
  // Every try takes a slot before the slow checks; a link that has used its tries is burnt.
  const tokenKey = resetSubmitKey("token", row.id);
  if (!(await consumeRateLimit(tokenKey, RESET_SUBMIT_PER_TOKEN.limit, RESET_SUBMIT_PER_TOKEN.windowMs))) {
    await burnResetToken(row.id);
    throw invalid();
  }
  // A refused password leaves the link usable for the tries that remain, so the person can try another.
  try {
    await assertPasswordNotReused(row.userId, password, "password");
  } catch (err) {
    if (err instanceof ValidationError && (await countRecentAttempts(tokenKey, RESET_SUBMIT_PER_TOKEN.windowMs)) >= RESET_SUBMIT_PER_TOKEN.limit) {
      await burnResetToken(row.id);
    }
    throw err;
  }
  // Hashing is slow, so it happens only once the token is known to be good.
  const passwordHash = await hashPassword(password);

  await db.$transaction(async (tx) => {
    // Claim the token atomically: only one request can move usedAt from null.
    const claim = await tx.passwordResetToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claim.count !== 1) throw invalid();
    const outgoing = await tx.user.findUnique({ where: { id: row.userId }, select: { passwordHash: true, email: true } });
    await tx.user.update({
      where: { id: row.userId },
      data: { passwordHash, mustChangePassword: false },
    });
    await recordPasswordHistory(tx, row.userId, passwordHash, outgoing?.passwordHash);
    await revokeUserSessions(row.userId, tx);
    // A lockout from earlier typos must not outlive the reset.
    if (outgoing) await clearSignInAttempts(tx, normalizeEmail(outgoing.email));
    if (ctx) {
      await writeAudit(tx, ctx, {
        action: "PASSWORD_RESET",
        resource: "users",
        resourceId: row.userId,
        summary: "Password reset from email link",
      });
    }
  });
}
