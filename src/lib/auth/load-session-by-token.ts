import type { Session, User } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { verifySessionToken } from "./session-token";

export type LoadedUser = Pick<User, "id" | "name" | "email" | "status" | "mustChangePassword">;
export type LoadedSession = { session: Session; user: LoadedUser };

// The pure part of readSession(): takes the raw token so it can be tested without cookies.
// Returns null unless the token verifies, the row is not revoked or expired, and the user is ACTIVE.
export async function loadSessionByToken(token: string | null | undefined): Promise<LoadedSession | null> {
  if (!token) return null;
  const sid = await verifySessionToken(token);
  if (!sid) return null;
  const row = await db.session.findUnique({ where: { id: sid }, include: { user: { select: { id: true, name: true, email: true, status: true, mustChangePassword: true } } },
  });
  if (!row) return null;
  const { user, ...session } = row;
  if (session.revokedAt !== null || session.expiresAt <= new Date()) return null;
  if (user.status !== "ACTIVE") return null;
  return { session, user };
}
