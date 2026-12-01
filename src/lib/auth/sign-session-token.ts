import { SignJWT } from "jose";
import { sessionSecret } from "./session-secret";
import { SESSION_TTL_MS } from "./session-ttl";

// Signs a session JWT (HS256) whose only claim of interest is the Session row id.
export async function signSessionToken(sid: string, ttlMs: number = SESSION_TTL_MS): Promise<string> {
  const key = sessionSecret();
  const expiresAt = Math.floor((Date.now() + ttlMs) / 1000);
  return new SignJWT({ sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key);
}
