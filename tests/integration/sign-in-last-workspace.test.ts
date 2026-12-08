import "./load-test-env";
import { beforeEach, describe, expect, it } from "vitest";
import { loadSessionByToken } from "@/lib/auth/load-session-by-token";
import { GLOBAL_SIGN_IN_KEY } from "@/lib/auth/rate-limit/limits";
import { REMEMBER_SESSION_TTL_MS, SESSION_TTL_MS } from "@/lib/auth/session-ttl";
import { db } from "@/lib/db/client";
import { switchWorkspace } from "@/lib/workspace/switch-workspace";
import { signIn } from "@/server/auth/sign-in";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";

const PASSWORD = "Old-Passphrase-42";

beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: GLOBAL_SIGN_IN_KEY } });
});

async function twoWorkspaces() {
  const first = await makeWorkspace("last-a");
  const second = await makeWorkspace("last-b");
  const user = await makeUser({ password: PASSWORD });
  await makeMembership(user.id, first.id, (await makeRole(first.id)).id);
  await makeMembership(user.id, second.id, (await makeRole(second.id)).id);
  return { first, second, user };
}

async function signInAs(email: string, remember = false) {
  const result = await signIn({ email, password: PASSWORD, remember });
  if (!result.ok) throw new Error("sign-in failed");
  return result;
}

describe("sign-in workspace", () => {
  it("opens the oldest workspace the first time", async () => {
    const { first, user } = await twoWorkspaces();
    expect((await signInAs(user.email)).workspaceId).toBe(first.id);
  });

  it("returns to the workspace used last, after a switch and a sign-out", async () => {
    const { second, user } = await twoWorkspaces();
    const one = await signInAs(user.email);
    const loaded = await loadSessionByToken(one.token);
    await switchWorkspace({ userId: user.id, sessionId: loaded!.session.id, targetWorkspaceId: second.id, viaMicrosoft: false });
    await db.session.update({ where: { id: loaded!.session.id }, data: { revokedAt: new Date() } });
    expect((await signInAs(user.email)).workspaceId).toBe(second.id);
  });

  it("falls back to another workspace when the last one is suspended", async () => {
    const { first, second, user } = await twoWorkspaces();
    const one = await signInAs(user.email);
    const loaded = await loadSessionByToken(one.token);
    await switchWorkspace({ userId: user.id, sessionId: loaded!.session.id, targetWorkspaceId: second.id, viaMicrosoft: false });
    await db.membership.update({ where: { userId_workspaceId: { userId: user.id, workspaceId: second.id } }, data: { status: "SUSPENDED" } });
    expect((await signInAs(user.email)).workspaceId).toBe(first.id);
  });
});

describe("session lifetime", () => {
  it("lasts 12 hours without Keep me signed in and 14 days with it", async () => {
    const { user } = await twoWorkspaces();
    const short = await loadSessionByToken((await signInAs(user.email, false)).token);
    const long = await loadSessionByToken((await signInAs(user.email, true)).token);
    const lifetime = (row: NonNullable<typeof short>) => row.session.expiresAt.getTime() - row.session.createdAt.getTime();
    expect(Math.abs(lifetime(short!) - SESSION_TTL_MS)).toBeLessThan(5_000);
    expect(Math.abs(lifetime(long!) - REMEMBER_SESSION_TTL_MS)).toBeLessThan(5_000);
  });
});
