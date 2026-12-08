import { db } from "@/lib/db/client";
import { signSessionToken } from "./session-token";
import { sessionTtlFor } from "./session-ttl-for";
import type { SessionClient } from "./session-client";

export type CreateSessionInput = {
  userId: string;
  workspaceId: string;
  ip?: string;
  userAgent?: string;
  /** "Keep me signed in" was ticked: the session (and its cookie) last 14 days, not 12 hours. */
  remember: boolean;
  /** Opened with Microsoft: the token says so, so a switch of workspace can be held to that workspace's sign-in setting. */
  via?: "microsoft";
};

// Inserts the Session row and returns the signed token to store in the cookie.
export async function createSession(input: CreateSessionInput, client: SessionClient = db): Promise<string> {
  const ttlMs = sessionTtlFor(input.remember);
  const row = await client.session.create({
    data: {
      userId: input.userId,
      workspaceId: input.workspaceId,
      expiresAt: new Date(Date.now() + ttlMs),
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    },
    select: { id: true },
  });
  return signSessionToken(row.id, ttlMs, input.via);
}
