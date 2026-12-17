import { describe, expect, it } from "vitest";
import { ACCESS_SESSION_TTL_MS, makeAccessSessionValue } from "./access-session-cookie";
import { checkAccessSessionValue } from "./check-access-session-value";
import { checkPortalSessionValue } from "./check-portal-session-value";
import { makePortalSessionValue } from "./make-portal-session-value";

// Made-up keys and ids only. Expiry values are milliseconds; the hand-off link uses seconds, which is checked elsewhere.
const KEY = Buffer.alloc(32, 5);
const NOW = Date.parse("2026-12-17T02:00:00Z");
const input = { recipientId: "zzRecipientA", sessionVersion: 2, userId: "zzUserMei", mode: "hand" as const };
const value = () => makePortalSessionValue(KEY, input, NOW);

describe("portal session value", () => {
  it("round-trips for the same recipient, version and user, and keeps the mode", () => {
    expect(checkPortalSessionValue(KEY, value(), input.recipientId, 2, NOW + 1000)).toEqual({ userId: "zzUserMei", mode: "hand" });
  });

  it("is refused when missing, long or made of garbage", () => {
    expect(checkPortalSessionValue(KEY, undefined, input.recipientId, 2, NOW)).toBeNull();
    expect(checkPortalSessionValue(KEY, "", input.recipientId, 2, NOW)).toBeNull();
    expect(checkPortalSessionValue(KEY, "a.b.c", input.recipientId, 2, NOW)).toBeNull();
    expect(checkPortalSessionValue(KEY, "x".repeat(400), input.recipientId, 2, NOW)).toBeNull();
  });

  it("is refused when the user, mode or expiry is altered", () => {
    const [user, mode, exp, mac] = value().split(".");
    expect(checkPortalSessionValue(KEY, [ "zzUserOther", mode, exp, mac ].join("."), input.recipientId, 2, NOW)).toBeNull();
    expect(checkPortalSessionValue(KEY, [user, "auto", exp, mac].join("."), input.recipientId, 2, NOW)).toBeNull();
    expect(checkPortalSessionValue(KEY, [user, mode, String(Number(exp) + 1000), mac].join("."), input.recipientId, 2, NOW)).toBeNull();
  });

  it("is refused for another recipient and after the session version has moved on", () => {
    expect(checkPortalSessionValue(KEY, value(), "zzRecipientB", 2, NOW)).toBeNull();
    expect(checkPortalSessionValue(KEY, value(), input.recipientId, 3, NOW)).toBeNull();
  });

  it("is refused once the thirty-minute expiry has passed", () => {
    const expired = NOW + ACCESS_SESSION_TTL_MS;
    expect(checkPortalSessionValue(KEY, value(), input.recipientId, 2, expired)).toBeNull();
    expect(checkPortalSessionValue(KEY, value(), input.recipientId, 2, expired - 1)).not.toBeNull();
  });

  it("refuses the access-code cookie value, and the access-code check refuses a portal value", () => {
    const code = makeAccessSessionValue(KEY, input.recipientId, 2, NOW);
    expect(checkPortalSessionValue(KEY, code, input.recipientId, 2, NOW)).toBeNull();
    expect(checkAccessSessionValue(KEY, value(), input.recipientId, 2, NOW)).toBe(false);
  });
});
