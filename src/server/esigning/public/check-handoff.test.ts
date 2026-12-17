import { describe, expect, it } from "vitest";
import { accessSessionMac } from "./access-session-mac";
import { checkHandoff } from "./check-handoff";
import { handoffMac } from "./handoff-mac";
import { makePortalSessionValue } from "./make-portal-session-value";

// Made-up keys and ids only.
const KEY = Buffer.alloc(32, 7);
const OTHER_KEY = Buffer.alloc(32, 9);
const NOW = Date.parse("2026-12-17T02:00:00Z");
const EXPIRES_SEC = Math.floor(NOW / 1000) + 120;
const RECIPIENT = { id: "zzRecipientA", sessionVersion: 3 };

function query(overrides: Partial<{ u: string; x: string; m: string; s: string; recipientId: string; sessionVersion: number; expiresAtSec: number }> = {}) {
  const u = overrides.u ?? "zzUserMei";
  const x = overrides.x ?? String(overrides.expiresAtSec ?? EXPIRES_SEC);
  const m = overrides.m ?? "auto";
  const s =
    overrides.s ??
    handoffMac(KEY, {
      recipientId: overrides.recipientId ?? RECIPIENT.id,
      userId: u,
      sessionVersion: overrides.sessionVersion ?? RECIPIENT.sessionVersion,
      mode: m as "auto" | "hand",
      expiresAtSec: Number(x),
    });
  return { u, x, m, s };
}

describe("checkHandoff", () => {
  it("accepts a valid hand-off and returns the user and mode", () => {
    expect(checkHandoff(KEY, query(), RECIPIENT, NOW)).toEqual({ userId: "zzUserMei", mode: "auto" });
  });

  it("refuses when the user id is altered", () => {
    expect(checkHandoff(KEY, { ...query(), u: "zzUserOther" }, RECIPIENT, NOW)).toBeNull();
  });

  it("refuses when the expiry is altered", () => {
    const q = query();
    expect(checkHandoff(KEY, { ...q, x: String(EXPIRES_SEC + 60) }, RECIPIENT, NOW)).toBeNull();
  });

  it("refuses when the mode is altered", () => {
    expect(checkHandoff(KEY, { ...query(), m: "hand" }, RECIPIENT, NOW)).toBeNull();
  });

  it("refuses when the signature is altered", () => {
    const q = query();
    expect(checkHandoff(KEY, { ...q, s: q.s.slice(0, -1) + (q.s.endsWith("A") ? "B" : "A") }, RECIPIENT, NOW)).toBeNull();
  });

  it("refuses a hand-off made for another recipient", () => {
    expect(checkHandoff(KEY, query(), { id: "zzRecipientB", sessionVersion: 3 }, NOW)).toBeNull();
  });

  it("refuses after the recipient's session version has moved on (a resend, a void, an email fix)", () => {
    expect(checkHandoff(KEY, query(), { id: RECIPIENT.id, sessionVersion: 4 }, NOW)).toBeNull();
  });

  it("refuses at exactly the expiry second, and accepts one second before", () => {
    const at = query({ expiresAtSec: Math.floor(NOW / 1000) });
    expect(checkHandoff(KEY, at, RECIPIENT, NOW)).toBeNull();
    const before = query({ expiresAtSec: Math.floor(NOW / 1000) + 1 });
    expect(checkHandoff(KEY, before, RECIPIENT, NOW)).not.toBeNull();
  });

  it("refuses a link signed with another key", () => {
    expect(checkHandoff(OTHER_KEY, query(), RECIPIENT, NOW)).toBeNull();
  });

  it("refuses an access-code MAC or a portal value offered as the signature", () => {
    const accessMac = accessSessionMac(KEY, RECIPIENT.id + "." + RECIPIENT.sessionVersion + "." + EXPIRES_SEC);
    expect(checkHandoff(KEY, { ...query(), s: accessMac }, RECIPIENT, NOW)).toBeNull();
    const portal = makePortalSessionValue(KEY, { recipientId: RECIPIENT.id, sessionVersion: 3, userId: "zzUserMei", mode: "auto" }, NOW);
    expect(checkHandoff(KEY, { ...query(), s: portal }, RECIPIENT, NOW)).toBeNull();
  });

  it("refuses a malformed expiry or user id before any MAC check", () => {
    expect(checkHandoff(KEY, { ...query(), x: "12a" }, RECIPIENT, NOW)).toBeNull();
    expect(checkHandoff(KEY, { ...query(), u: "bad id!" }, RECIPIENT, NOW)).toBeNull();
    expect(checkHandoff(KEY, { ...query(), m: "later" }, RECIPIENT, NOW)).toBeNull();
  });
});
