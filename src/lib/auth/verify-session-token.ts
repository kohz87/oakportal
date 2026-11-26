import { jwtVerify } from "jose";
import { sessionSecret } from "./session-secret";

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
