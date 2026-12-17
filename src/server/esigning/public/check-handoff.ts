import { timingSafeEqual } from "node:crypto";
import { handoffMac } from "./handoff-mac";
import type { SignNowMode } from "./sign-now-mode";

const USER_ID = /^[A-Za-z0-9_-]{1,64}$/;

// The hand-off query {u, x, m, s} checked against one recipient. Returns the user and mode when the signature matches,
// the expiry (in seconds) is still ahead of now, and the query is well formed. Otherwise null. Nothing is said about which part failed.
export function checkHandoff(
  key: Buffer,
  query: { u: string; x: string; m: string; s: string },
  recipient: { id: string; sessionVersion: number },
  nowMs: number,
): { userId: string; mode: SignNowMode } | null {
  if (!USER_ID.test(query.u) || !/^\d{1,12}$/.test(query.x)) return null;
  if (query.m !== "auto" && query.m !== "hand") return null;
  const expiresAtSec = Number(query.x);
  if (expiresAtSec * 1000 <= nowMs) return null;
  const expected = Buffer.from(
    handoffMac(key, { recipientId: recipient.id, userId: query.u, sessionVersion: recipient.sessionVersion, mode: query.m, expiresAtSec }),
  );
  const given = Buffer.from(query.s);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return { userId: query.u, mode: query.m };
}
