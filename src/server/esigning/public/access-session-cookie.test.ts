import { describe, expect, it } from "vitest";
import { ACCESS_SESSION_TTL_MS, checkAccessSessionValue, makeAccessSessionValue } from "./access-session-cookie";

const key = Buffer.alloc(32, 7);
const now = Date.parse("2026-11-25T10:00:00Z");

describe("access session cookie", () => {
  it("accepts its own value before it expires", () => {
    const value = makeAccessSessionValue(key, "rcp1", 2, now);
    expect(checkAccessSessionValue(key, value, "rcp1", 2, now + 1000)).toBe(true);
  });
  it("rejects after expiry, for another recipient, or after a session version bump", () => {
    const value = makeAccessSessionValue(key, "rcp1", 2, now);
    expect(checkAccessSessionValue(key, value, "rcp1", 2, now + ACCESS_SESSION_TTL_MS + 1)).toBe(false);
    expect(checkAccessSessionValue(key, value, "rcp2", 2, now)).toBe(false);
    expect(checkAccessSessionValue(key, value, "rcp1", 3, now)).toBe(false);
  });
  it("rejects a tampered value or a different key", () => {
    const value = makeAccessSessionValue(key, "rcp1", 2, now);
    expect(checkAccessSessionValue(key, value.replace(/^\d+/, "9999999999999"), "rcp1", 2, now)).toBe(false);
    expect(checkAccessSessionValue(Buffer.alloc(32, 8), value, "rcp1", 2, now)).toBe(false);
    expect(checkAccessSessionValue(key, undefined, "rcp1", 2, now)).toBe(false);
  });
});
