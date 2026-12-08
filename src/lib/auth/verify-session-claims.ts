import { jwtVerify } from "jose";
import { sessionSecret } from "./session-secret";

export type SessionClaims = { sid: string; viaMicrosoft: boolean };

// Returns the Session row id and whether the session was opened with Microsoft, or null for any token that does not verify.
// A missing or short SESSION_SECRET still throws, so config errors are not hidden.
export async function verifySessionClaims(token: string): Promise<SessionClaims | null> {
  const key = sessionSecret();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    // A session token has no audience. Any other signed token of this app (the Microsoft flow cookie has one) is not a session.
    if (payload.aud !== undefined) return null;
    return typeof payload.sid === "string" ? { sid: payload.sid, viaMicrosoft: payload.via === "microsoft" } : null;
  } catch {
    return null;
  }
}
