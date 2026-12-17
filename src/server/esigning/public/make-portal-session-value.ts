import { ACCESS_SESSION_TTL_MS } from "./access-session-cookie";
import { accessSessionMac } from "./access-session-mac";
import type { SignNowMode } from "./sign-now-mode";

// The value of the browser cookie that a verified hand-off leaves: userId.mode.expiryMs.mac. It is good for the session TTL.
export function makePortalSessionValue(
  key: Buffer,
  input: { recipientId: string; sessionVersion: number; userId: string; mode: SignNowMode },
  nowMs: number,
): string {
  const exp = String(nowMs + ACCESS_SESSION_TTL_MS);
  const fields = [input.recipientId, input.sessionVersion, input.userId, input.mode, exp];
  const mac = accessSessionMac(key, "esign-portal:" + fields.join("|"));
  return [input.userId, input.mode, exp, mac].join(".");
}
