import { SignJWT, jwtVerify } from "jose";
import { SESSION_TTL_MS } from "./session-ttl";
import { sessionSecret } from "./session-secret";

// Signs a session JWT (HS256) whose only claim of interest is the Session row id.
export async function signSessionToken(sid: string): Promise<string> {
  const key = sessionSecret();
  const expiresAt = Math.floor((Date.now() + SESSION_TTL_MS) / 1000);
  return new SignJWT({ sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key);
}

// Returns the Session row id, or null for any token that does not verify.
// A missing or short SESSION_SECRET still throws, so config errors are not hidden.
export async function verifySessionToken(token: string): Promise<string | null> {
  const key = sessionSecret();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return typeof payload.sid === "string" ? payload.sid : null;
  } catch {
    return null;
  }
}
