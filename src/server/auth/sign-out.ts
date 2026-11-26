import { revokeSession } from "@/lib/auth/revoke-session";
import { verifySessionToken } from "@/lib/auth/session-token";

// The caller clears the cookie with clearSessionCookie().
export async function signOut(token: string | null | undefined): Promise<void> {
  if (!token) return;
  const sid = await verifySessionToken(token);
  if (sid) await revokeSession(sid);
}
