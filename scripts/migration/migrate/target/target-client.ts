import type { PrismaClient } from "@/generated/prisma/client";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";

// The Oakportal client from the app. The URL guard runs before the client module reads DATABASE_URL.
export async function loadTargetClient(): Promise<PrismaClient> {
  assertOakportalDatabaseUrl(process.env.DATABASE_URL, "DATABASE_URL");
  const { db } = await import("@/lib/db/client");
  return db;
}
