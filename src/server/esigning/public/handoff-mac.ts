import { accessSessionMac } from "./access-session-mac";
import type { SignNowMode } from "./sign-now-mode";

// The signature on a sign-now hand-off link. It binds the recipient, the signed-in user, the recipient's current session
// version (so any change to the envelope cancels it), the mode and the expiry.
export function handoffMac(
  key: Buffer,
  parts: { recipientId: string; userId: string; sessionVersion: number; mode: SignNowMode; expiresAtSec: number },
): string {
  const fields = [parts.recipientId, parts.userId, parts.sessionVersion, parts.mode, parts.expiresAtSec];
  return accessSessionMac(key, "esign-handoff:" + fields.join("|"));
}
