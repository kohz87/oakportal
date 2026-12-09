import type { Session, User } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { microsoftSessionAllowed } from "@/server/auth/microsoft/microsoft-session-allowed";
import { verifySessionClaims } from "./verify-session-claims";

export type LoadedUser = Pick<User, "id" | "name" | "email" | "status" | "mustChangePassword">;
export type LoadedSession = { session: Session; user: LoadedUser; viaMicrosoft: boolean };

// The pure part of readSession(): takes the raw token so it can be tested without cookies.
// Returns null unless the token verifies, the row is not revoked or expired, and the user is ACTIVE (and, for a Microsoft session, Microsoft sign-in still applies).
export async function loadSessionByToken(token: string | null | undefined): Promise<LoadedSession | null> {
  if (!token) return null;
  const claims = await verifySessionClaims(token);
  if (!claims) return null;
  const row = await db.session.findUnique({ where: { id: claims.sid }, include: { user: { select: { id: true, name: true, email: true, status: true, mustChangePassword: true, microsoftOid: true } } },
  });
  if (!row) return null;
  const { user: loadedUser, ...session } = row;
  const { microsoftOid, ...user } = loadedUser;
  if (session.revokedAt !== null || session.expiresAt <= new Date()) return null;
  if (user.status !== "ACTIVE") return null;
  // A session opened with Microsoft stops working once its workspace no longer has Microsoft sign-in on, or the person's Microsoft account is
  // unlinked. (The Session row does not say how it was opened, so this is checked on use.) A password session is not affected.
  if (claims.viaMicrosoft && !(await microsoftSessionAllowed(session.workspaceId, microsoftOid !== null))) return null;
  return { session, user, viaMicrosoft: claims.viaMicrosoft };
}
