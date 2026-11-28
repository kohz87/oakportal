import { db } from "@/lib/db/client";

// Gives a slot back (a sign-in that succeeded does not count against the global limit).
export async function releaseRateSlot(id: string): Promise<void> {
  await db.authAttempt.deleteMany({ where: { id } });
}
