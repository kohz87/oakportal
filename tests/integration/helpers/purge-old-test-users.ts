import type { PrismaClient } from "@/generated/prisma/client";

const BATCH = 5000;

// Deletes the users that makeUser left behind (email "user-<12 hex>@example.test") that were created before the cutoff
// and belong to no workspace. Users are install-wide, so purging workspaces never removes them, and a test database that
// is never cleaned grows to hundreds of thousands of users, which slows every sign-in and user-list query in the tests.
// A batch that fails is skipped. Returns how many users were removed.
export async function purgeOldTestUsers(db: PrismaClient, cutoff: Date): Promise<number> {
  let removed = 0;
  for (;;) {
    let count: number;
    try {
      count = await db.$executeRaw`
        DELETE FROM "User" WHERE id IN (
          SELECT u.id FROM "User" u
          WHERE u."createdAt" < ${cutoff} AND u.email ~ '^user-[0-9a-f]{12}@example\\.test$'
            AND NOT EXISTS (SELECT 1 FROM "Membership" m WHERE m."userId" = u.id)
          LIMIT ${BATCH})`;
    } catch {
      return removed;
    }
    removed += count;
    if (count < BATCH) return removed;
  }
}
