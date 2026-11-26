import { db } from "@/lib/db/client";
import type { SessionClient } from "./session-client";

export async function revokeSession(sessionId: string, client: SessionClient = db): Promise<void> {
  await client.session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
