import { createHmac } from "node:crypto";

// The signature server.mjs puts beside the socket address: HMAC-SHA256 of the address, keyed from SESSION_SECRET.
// server.mjs computes the same value with the same recipe.
export function signSocketIp(ip: string, secret: string): string {
  const key = createHmac("sha256", secret).update("oakportal-socket-ip").digest();
  return createHmac("sha256", key).update(ip).digest("hex");
}
