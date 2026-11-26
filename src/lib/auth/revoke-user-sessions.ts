import { db } from "@/lib/db/client";
import type { SessionClient } from "./session-client";

export async function revokeUserSessions(userId: string, client: SessionClient = db): Promise<void> {
  await client.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
