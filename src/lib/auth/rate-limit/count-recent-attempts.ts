import { db } from "@/lib/db/client";

// Counts attempts recorded under a key within the last windowMs. AuthAttempt is a global security table.
export async function countRecentAttempts(key: string, windowMs: number): Promise<number> {
  return db.authAttempt.count({
    where: { key, at: { gte: new Date(Date.now() - windowMs) } },
  });
}
