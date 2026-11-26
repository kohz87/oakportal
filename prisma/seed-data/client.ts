import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../../src/generated/prisma/client";

// Seed-only Prisma client. Raw prisma is allowed here (see docs/CONTRACTS.md §2).
export function createSeedClient(connectionString: string): { db: PrismaClient; pool: Pool } {
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return { db: new PrismaClient({ adapter }), pool };
}
