import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ consume: vi.fn() }));
vi.mock("@/lib/crypto/derive-subkey", () => ({ deriveSubkey: () => Buffer.alloc(32, 7) }));
vi.mock("@/lib/auth/rate-limit/consume-rate-limit", () => ({ consumeRateLimit: mocks.consume }));

import { checkNameCheckRate } from "./check-name-check-rate";
import { nameCheckRateKey } from "./name-check-rate-key";

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

describe("checkNameCheckRate", () => {
  beforeEach(() => {
    mocks.consume.mockReset().mockResolvedValue(true);
  });

  it("takes the minute, address-and-form, and form allowances, with their limits", async () => {
    expect(await checkNameCheckRate("203.0.113.9", "hl-test-abc123")).toBe(true);
    const limits = mocks.consume.mock.calls.map((call) => [call[1], call[2]]);
    expect(limits).toEqual([[20, MINUTE], [120, HOUR], [3000, HOUR]]);
  });

  it("stops at the first allowance that is full", async () => {
    mocks.consume.mockResolvedValueOnce(false);
    expect(await checkNameCheckRate("203.0.113.9", "hl-test-abc123")).toBe(false);
    expect(mocks.consume).toHaveBeenCalledTimes(1);
  });

  it("with no address, only the per-form allowance applies", async () => {
    expect(await checkNameCheckRate(undefined, "hl-test-abc123")).toBe(true);
    expect(mocks.consume.mock.calls.map((call) => call[1])).toEqual([3000]);
  });

  it("uses keys that hold no address and differ from the save and submit keys", async () => {
    await checkNameCheckRate("203.0.113.9", "hl-test-abc123");
    for (const call of mocks.consume.mock.calls) {
      expect(String(call[0])).not.toContain("203.0.113.9");
      expect(String(call[0]).startsWith("form:")).toBe(false);
    }
  });
});

describe("nameCheckRateKey", () => {
  it("is the same for every address in one IPv6 /64, and differs between scopes and addresses", () => {
    const a = nameCheckRateKey("2001:db8:1:2::1", "minute");
    expect(nameCheckRateKey("2001:db8:1:2::99", "minute")).toBe(a);
    expect(nameCheckRateKey("2001:db8:1:3::1", "minute")).not.toBe(a);
    expect(nameCheckRateKey("2001:db8:1:2::1", "form:x")).not.toBe(a);
  });
});
