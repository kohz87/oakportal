import { db } from "@/lib/db/client";
import { signSessionToken } from "./session-token";
import { SESSION_TTL_MS } from "./session-ttl";
import type { SessionClient } from "./session-client";

export type CreateSessionInput = {
  userId: string;
  workspaceId: string;
  ip?: string;
  userAgent?: string;
};

// Inserts the Session row and returns the signed token to store in the cookie.
export async function createSession(input: CreateSessionInput, client: SessionClient = db): Promise<string> {
  const row = await client.session.create({
    data: {
      userId: input.userId,
      workspaceId: input.workspaceId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    },
    select: { id: true },
  });
  return signSessionToken(row.id);
}
