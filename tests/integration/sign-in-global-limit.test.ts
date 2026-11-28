import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";

// This file gets a global key of its own, so sign-ins from test files running in parallel cannot move its counts.
const own = vi.hoisted(() => ({ key: "sign-in:global:test-" + Math.random().toString(36).slice(2) }));
vi.mock("@/lib/auth/rate-limit/limits", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/rate-limit/limits")>()),
  GLOBAL_SIGN_IN_KEY: own.key,
}));
import { GLOBAL_SIGN_IN_KEY, SIGN_IN_GLOBAL } from "@/lib/auth/rate-limit/limits";
import { takeRateSlot } from "@/lib/auth/rate-limit/take-rate-slot";
import { db } from "@/lib/db/client";
import { signIn } from "@/server/auth/sign-in";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const PASSWORD = "Harbourline-Phrase-42";
const TIMEOUT = 120_000;
const burstKey = "test-burst:" + uniqueSuffix();

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: [burstKey, own.key] } } });
});

const globalCount = () => db.authAttempt.count({ where: { key: GLOBAL_SIGN_IN_KEY } });

// The global key is shared with other test files that sign in, so the burst runs on a key of its own with the same rule.
describe("global sign-in limit", () => {
  it("lets only the limit of a parallel burst take a slot", async () => {
    const taken = await Promise.all(
      Array.from({ length: SIGN_IN_GLOBAL.limit + 30 }, () => takeRateSlot(burstKey, SIGN_IN_GLOBAL.limit, SIGN_IN_GLOBAL.windowMs)),
    );
    expect(taken.filter((id) => id !== null)).toHaveLength(SIGN_IN_GLOBAL.limit);
    expect(await db.authAttempt.count({ where: { key: burstKey } })).toBe(SIGN_IN_GLOBAL.limit);
  }, TIMEOUT);

  it("counts a failed sign-in once and a successful one not at all", async () => {
    const ws = await makeWorkspace("global-limit");
    const role = await makeRole(ws.id, [["companies", "READ"]]);
    const user = await makeUser({ password: PASSWORD });
    await makeMembership(user.id, ws.id, role.id);
    const before = await globalCount();
    for (let i = 0; i < 3; i++) expect((await signIn({ email: user.email, password: PASSWORD })).ok).toBe(true);
    expect(await globalCount()).toBe(before);
    await signIn({ email: user.email, password: "Nope-Nope-Nope-1" });
    expect(await globalCount()).toBe(before + 1);
  }, TIMEOUT);
});
