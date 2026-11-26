import { createHmac } from "node:crypto";

export function accessSessionMac(key: Buffer, payload: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}
