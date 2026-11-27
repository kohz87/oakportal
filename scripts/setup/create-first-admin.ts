import "dotenv/config";
import { describeDatabaseTarget } from "../../prisma/seed-data/describe-database-target";
import { createSeedClient } from "../../prisma/seed-data/client";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";
import { applyStarterSet } from "./lib/apply-starter-set";
import type { AdminPassword } from "./lib/first-admin-types";
import { generateStrongPassword } from "./lib/generate-password";
import { parseSetupArgs } from "./lib/parse-setup-args";
import { printStarterSet } from "./lib/print-starter-set";
import { printSetupSummary } from "./lib/print-setup-summary";
import { readAdminPassword } from "./lib/read-admin-password";
import { setupFirstAdmin } from "./lib/setup-first-admin";
import { SETUP_USAGE } from "./lib/setup-usage";

// Creates the first workspace and its Admin on a fresh install. Run with --help for the arguments.
async function main(): Promise<void> {
  if (process.argv.includes("--help")) {
    console.log(SETUP_USAGE);
    return;
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set. Add it to the app .env file first.");
  assertOakportalDatabaseUrl(databaseUrl);
  const { generatePassword, withStarterSet, request } = parseSetupArgs(process.argv.slice(2));
  const passwordFor = async (): Promise<AdminPassword> =>
    generatePassword
      ? { password: generateStrongPassword(), generated: true }
      : { password: await readAdminPassword(), generated: false };
  const { db, pool } = createSeedClient(databaseUrl);
  try {
    const result = await setupFirstAdmin(db, request, passwordFor);
    // The summary (with any generated password) goes out before the seed starts: if the seed fails, the password is not lost.
    printSetupSummary(result, describeDatabaseTarget(databaseUrl), [], withStarterSet);
    if (withStarterSet) printStarterSet(await applyStarterSet(db, result.workspaceId));
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error("Setup failed: " + message);
  process.exitCode = 1;
});
