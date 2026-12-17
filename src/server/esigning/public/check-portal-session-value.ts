import { timingSafeEqual } from "node:crypto";
import { accessSessionMac } from "./access-session-mac";
import type { SignNowMode } from "./sign-now-mode";

const USER_ID = /^[A-Za-z0-9_-]{1,64}$/;
// Expiry in milliseconds since 1970: thirteen digits today. Seconds (used by the hand-off link) are a different unit.
const EXPIRY_MS = /^\d{1,15}$/;
const MAX_VALUE_LENGTH = 300;

// Checks the portal cookie for one recipient. True only for a well-formed value, an expiry still ahead, and a matching MAC.
// A value of the access-code cookie or of the hand-off link cannot pass, because each MAC has its own prefix.
export function checkPortalSessionValue(
  key: Buffer,
  value: string | undefined,
  recipientId: string,
  sessionVersion: number,
  nowMs: number,
): { userId: string; mode: SignNowMode } | null {
  if (!value || value.length > MAX_VALUE_LENGTH) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [userId, mode, exp, mac] = parts as [string, string, string, string];
  if (!USER_ID.test(userId) || (mode !== "auto" && mode !== "hand")) return null;
  if (!EXPIRY_MS.test(exp) || Number(exp) <= nowMs) return null;
  const expected = Buffer.from(accessSessionMac(key, "esign-portal:" + [recipientId, sessionVersion, userId, mode, exp].join("|")));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return { userId, mode };
}
