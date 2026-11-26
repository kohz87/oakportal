import { writeAudit } from "@/lib/audit/write-audit";
import { createSession } from "@/lib/auth/create-session";
import { verifyPassword } from "@/lib/auth/verify-password";
import { db } from "@/lib/db/client";
import { firstActiveCtx } from "@/lib/workspace/first-active-ctx";
import { getDummyHash } from "./dummy-hash";
import { normalizeEmail } from "./normalize-email";
import { signInSchema } from "./schemas";

export const GENERIC_SIGN_IN_ERROR = "Email or password is incorrect.";

export type SignInInput = { email: string; password: string; ip?: string; userAgent?: string };

export type SignInResult =
  | { ok: true; token: string; userId: string; workspaceId: string; mustChangePassword: boolean }
  | { ok: false; error: string };

// Every failure returns this same result, so the response does not show which check failed.
const FAILED: SignInResult = { ok: false, error: GENERIC_SIGN_IN_ERROR };

// The caller sets the cookie with setSessionCookie(token).
export async function signIn(input: SignInInput): Promise<SignInResult> {
  const parsed = signInSchema.safeParse({ email: input.email, password: input.password });
  if (!parsed.success) return FAILED;
  const email = normalizeEmail(parsed.data.email);
  const user = await db.user.findUnique({ where: { email }, omit: { passwordHash: false } });
  const passwordHash = user ? user.passwordHash : await getDummyHash();
  const passwordOk = await verifyPassword(parsed.data.password, passwordHash);
  if (!user || !passwordOk || user.status !== "ACTIVE") return FAILED;
  const ctx = await firstActiveCtx(user.id);
  if (!ctx) return FAILED;
  const token = await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const created = await createSession(
      { userId: user.id, workspaceId: ctx.workspaceId, ip: input.ip, userAgent: input.userAgent },
      tx,
    );
    await writeAudit(tx, ctx, {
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
