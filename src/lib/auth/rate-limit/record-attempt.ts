import { db } from "@/lib/db/client";

// Records one attempt under a key. Call it for every attempt, whether or not it succeeds.
export async function recordAttempt(key: string): Promise<void> {
  await db.authAttempt.create({ data: { key } });
}
