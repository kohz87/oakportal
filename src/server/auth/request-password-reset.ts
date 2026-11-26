import { randomBytes } from "node:crypto";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { db } from "@/lib/db/client";
import { sendMail } from "@/lib/mail/send-mail";
import { firstActiveCtx } from "@/lib/workspace/first-active-ctx";
import { normalizeEmail } from "./normalize-email";
import { requestResetSchema } from "./schemas";
import { RESET_TOKEN_TTL_MS } from "./reset-ttl";

// Always returns ok, so the response never shows whether the email belongs to an account.
export async function requestPasswordReset(input: { email: string }): Promise<{ ok: true }> {
  const parsed = requestResetSchema.safeParse(input);
  if (!parsed.success) return { ok: true };
  const email = normalizeEmail(parsed.data.email);
  const user = await db.user.findUnique({ where: { email }, select: { id: true, status: true } });
  if (!user || user.status !== "ACTIVE") return { ok: true };
  const ctx = await firstActiveCtx(user.id);
  if (!ctx) return { ok: true };

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await db.$transaction(async (tx) => {
    // Older unused links stop working once a new one is issued.
    await tx.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt },
    });
  });

  const base = process.env.APP_URL ?? "http://localhost:3100";
  const link = base + "/reset-password?token=" + encodeURIComponent(token);
  try {
    await sendMail(ctx, {
      to: [email],
      subject: "Reset your Oakportal password",
      text: "Use this link within 30 minutes to choose a new password:\n\n" + link + "\n\nIf you did not ask for this, ignore this email.",
    });
  } catch {
    // A delivery failure must not reveal whether the account exists, so it is not surfaced to the caller.
    console.error("Password reset email could not be sent for user " + user.id);
  }
  return { ok: true };
}
