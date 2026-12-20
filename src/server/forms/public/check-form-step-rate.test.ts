import { beforeEach, describe, expect, it, vi } from "vitest";

// The rate-limit store is replaced by a fake, so the test checks the keys and the decision only.
const checkRateLimit = vi.fn();
const recordAttempt = vi.fn();
vi.mock("@/lib/auth/rate-limit/check-rate-limit", () => ({ checkRateLimit: (...args: unknown[]) => checkRateLimit(...args) }));
vi.mock("@/lib/auth/rate-limit/record-attempt", () => ({ recordAttempt: (...args: unknown[]) => recordAttempt(...args) }));

vi.mock("@/server/forms/hash-form-token", () => ({ hashFormToken: (value: string) => "h-" + value }));

const { checkFormStepRate } = await import("./check-form-step-rate");

beforeEach(() => {
  checkRateLimit.mockReset();
  recordAttempt.mockReset();
});

describe("checkFormStepRate", () => {
  it("within the limit passes and records each key", async () => {
    checkRateLimit.mockResolvedValue({ ok: true });
    expect(await checkFormStepRate("203.0.113.7", "pub-1")).toBe(true);
    expect(recordAttempt).toHaveBeenCalledTimes(3);
    expect(recordAttempt.mock.calls.map((call) => String(call[0]).split(":").slice(0, 3).join(":"))).toEqual(["form:step:ip", "form:step:ip", "form:step:all"]);
  });

  it("over the per-address limit refuses and records nothing", async () => {
    checkRateLimit.mockResolvedValue({ ok: false });
    expect(await checkFormStepRate("203.0.113.7", "pub-1")).toBe(false);
    expect(recordAttempt).not.toHaveBeenCalled();
  });

  it("uses step keys, so a step never uses up the save or submit buckets", async () => {
    checkRateLimit.mockResolvedValue({ ok: true });
    await checkFormStepRate("203.0.113.7", "pub-1");
    const keys = (checkRateLimit.mock.calls[0][0] as { key: string }[]).map((rule) => rule.key);
    expect(keys.every((key) => key.startsWith("form:step:"))).toBe(true);
  });

  it("with no address only the per-form key applies", async () => {
    checkRateLimit.mockResolvedValue({ ok: true });
    await checkFormStepRate(undefined, "pub-1");
    const keys = (checkRateLimit.mock.calls[0][0] as { key: string }[]).map((rule) => rule.key);
    expect(keys).toHaveLength(1);
    expect(keys[0].startsWith("form:step:all:")).toBe(true);
  });
});
