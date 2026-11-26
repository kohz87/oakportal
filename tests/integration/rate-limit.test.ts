import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { countRecentAttempts } from "@/lib/auth/rate-limit/count-recent-attempts";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { SIGN_IN_PER_ACCOUNT, signInKey } from "@/lib/auth/rate-limit/limits";
import { db } from "@/lib/db/client";

const suffix = randomBytes(4).toString("hex");
const MINUTE_MS = 60 * 1000;

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { contains: suffix } } });
  await db.$disconnect();
});

describe("rate limit", () => {
  it("counts only attempts inside the window", async () => {
    const key = "test:" + suffix + ":window";
    await recordAttempt(key);
    await recordAttempt(key);
    await db.authAttempt.create({ data: { key, at: new Date(Date.now() - 2 * 60 * MINUTE_MS) } });

    expect(await countRecentAttempts(key, 15 * MINUTE_MS)).toBe(2);
    expect(await countRecentAttempts(key, 3 * 60 * MINUTE_MS)).toBe(3);
  });

  it("allows a key under its limit", async () => {
    const key = "test:" + suffix + ":under";
    await recordAttempt(key);

    const result = await checkRateLimit([{ key, limit: SIGN_IN_PER_ACCOUNT.limit, windowMs: SIGN_IN_PER_ACCOUNT.windowMs }]);
    expect(result).toEqual({ ok: true });
  });

  it("blocks once a key reaches its limit, with a retry time", async () => {
    const key = "test:" + suffix + ":over";
    for (let i = 0; i < SIGN_IN_PER_ACCOUNT.limit; i++) await recordAttempt(key);

    const result = await checkRateLimit([{ key, limit: SIGN_IN_PER_ACCOUNT.limit, windowMs: SIGN_IN_PER_ACCOUNT.windowMs }]);
    expect(result).toEqual({ ok: false, retryAfterSeconds: 15 * 60 });
  });

  it("blocks when any one of several keys is over its limit", async () => {
    const open = "test:" + suffix + ":open";
    const full = "test:" + suffix + ":full";
    await recordAttempt(full);

    const result = await checkRateLimit([
      { key: open, limit: 5, windowMs: 15 * MINUTE_MS },
      { key: full, limit: 1, windowMs: 15 * MINUTE_MS },
    ]);
    expect(result.ok).toBe(false);
  });

  it("builds the same account key for different spellings of an email", () => {
    expect(signInKey("  Mei.Ling@Example.test ")).toBe(signInKey("mei.ling@example.test"));
    expect(signInKey("a@example.test")).not.toBe(signInKey("b@example.test"));
  });
});
