import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to the app .env file before starting Oakportal.",
    );
  }
  const adapter = new PrismaPg(new Pool({ connectionString }));
  return new PrismaClient({ adapter });
}

const globalForDb = globalThis as unknown as { oakportalDb?: PrismaClient };

export const db: PrismaClient = globalForDb.oakportalDb ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.oakportalDb = db;
}
