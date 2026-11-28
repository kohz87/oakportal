import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { assertOakportalDatabaseUrl } from "./assert-oakportal-db";
import { readPoolMax } from "./pool-max";

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to the app .env file before starting Oakportal.",
    );
  }
  // The pool gets the checked host, port, database and user, not the raw string.
  const adapter = new PrismaPg(new Pool({ ...assertOakportalDatabaseUrl(connectionString), max: readPoolMax() }));
  // passwordHash is never returned unless a query asks for it (select or omit: { passwordHash: false }).
  return new PrismaClient({ adapter, omit: { user: { passwordHash: true } } });
}

const globalForDb = globalThis as unknown as { oakportalDb?: PrismaClient };

export const db: PrismaClient = globalForDb.oakportalDb ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.oakportalDb = db;
}
