import "./load-test-env";
import { beforeEach, describe, expect, it } from "vitest";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { GLOBAL_SIGN_IN_KEY, signInKey } from "@/lib/auth/rate-limit/limits";
import { db } from "@/lib/db/client";
import { signIn } from "@/server/auth/sign-in";
import { resetPassword } from "@/server/auth/reset-password";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const PASSWORD = "Harbourline-Phrase-42";
const WRONG = "Nope-Nope-Nope-1";
const TIMEOUT = 60_000;

beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: GLOBAL_SIGN_IN_KEY } });
});

async function member() {
  const ws = await makeWorkspace("signin-lockout");
  const role = await makeRole(ws.id, [["companies", "READ"]]);
  const user = await makeUser({ password: PASSWORD });
  await makeMembership(user.id, ws.id, role.id);
  return user;
}

describe("sign-in lockout", () => {
  it("forgets earlier typos after a successful sign-in", async () => {
    const user = await member();
    for (let i = 0; i < 4; i++) await signIn({ email: user.email, password: WRONG });
    expect((await signIn({ email: user.email, password: PASSWORD })).ok).toBe(true);
    for (let i = 0; i < 4; i++) await signIn({ email: user.email, password: WRONG });
    expect((await signIn({ email: user.email, password: PASSWORD })).ok).toBe(true);
  }, TIMEOUT);

  it("clears the lockout when the password is reset", async () => {
    const user = await member();
    for (let i = 0; i < 5; i++) await signIn({ email: user.email, password: WRONG });
    expect((await signIn({ email: user.email, password: PASSWORD })).ok).toBe(false);
    const token = "lockout-" + uniqueSuffix() + "-".padEnd(30, "x");
    await db.passwordResetToken.create({ data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt: new Date(Date.now() + 3_600_000) } });
    await resetPassword({ token, password: "Kopi-Lane-Fresh-77" });
    expect((await signIn({ email: user.email, password: "Kopi-Lane-Fresh-77" })).ok).toBe(true);
  }, TIMEOUT);

  it("lets only five of a parallel burst through to the password check", async () => {
    const user = await member();
    const results = await Promise.all(Array.from({ length: 16 }, () => signIn({ email: user.email, password: WRONG })));
    const limited = results.filter((r) => !r.ok && r.message !== undefined).length;
    expect(limited).toBe(11);
    expect(await db.authAttempt.count({ where: { key: signInKey(user.email) } })).toBe(5);
  }, TIMEOUT);
});
