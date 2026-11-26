import { accessSessionMac } from "./access-session-mac";
import { ACCESS_SESSION_TTL_MS } from "./access-session-cookie";

export function makeAccessSessionValue(key: Buffer, recipientId: string, sessionVersion: number, nowMs: number): string {
  const exp = String(nowMs + ACCESS_SESSION_TTL_MS);
  return exp + "." + accessSessionMac(key, recipientId + "." + sessionVersion + "." + exp);
}
