import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { createSeedClient } from "../../prisma/seed-data/client";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";
import { parseRepairArgs, REPAIR_USAGE } from "./lib/parse-repair-args";
import { repairDuplicateOccurrences } from "./lib/repair-duplicate-occurrences";

// Finds charges (a fee line and period) with more than one live billing row and cancels the extras of the clean ones,
// keeping the row with the current generation keys. Dry run by default: it changes nothing. The report (ids and reason codes
// only) goes to --out; with --apply it is first written as a plan (state "plan") before each workspace's change is committed,
// and rewritten with state "committed" once the run has been committed, so a rolled-back run is never read as applied. Run with --help for the arguments.
async function main(): Promise<void> {
  if (process.argv.includes("--help")) {
    console.log(REPAIR_USAGE);
    return;
  }
  const args = parseRepairArgs(process.argv.slice(2));
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set. Add it to the app .env file first.");
  assertOakportalDatabaseUrl(databaseUrl);
  const { db, pool } = createSeedClient(databaseUrl);
  try {
    const report = await repairDuplicateOccurrences(db, {
      apply: args.apply,
      workspaceId: args.workspaceId,
      writeReport: (current) => writeFile(args.out, JSON.stringify(current, null, 2) + "\n", "utf8"),
    });
    console.log(
      report.mode + " (" + report.state + "): " + report.groupsFound + " repeated charges, " + report.resolved.length + " resolvable, " +
        report.skipped.length + " skipped, " + report.cancelled + " rows cancelled. Report: " + args.out,
    );
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
