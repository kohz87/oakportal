import { verifySessionClaims } from "./verify-session-claims";

// Returns the Session row id, or null for any token that does not verify.
export async function verifySessionToken(token: string): Promise<string | null> {
  return (await verifySessionClaims(token))?.sid ?? null;
}
