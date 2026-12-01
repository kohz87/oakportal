import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { db } from "../../src/lib/db/client";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";
import { parseRegenerateArgs, REGENERATE_USAGE } from "./lib/parse-regenerate-args";
import { regenerateDeadlines } from "./lib/regenerate-deadlines";

// Makes the deadlines that were never generated (for example for services copied in from another system) through the same
// reconcile the daily job runs. Dry run by default: it changes nothing. The report (ids, counts and reason codes only) goes to
// --out. Run with --help for the arguments.
async function main(): Promise<void> {
  if (process.argv.includes("--help")) {
    console.log(REGENERATE_USAGE);
    return;
  }
  const args = parseRegenerateArgs(process.argv.slice(2));
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set. Add it to the app .env file first.");
  assertOakportalDatabaseUrl(databaseUrl);
  try {
    const report = await regenerateDeadlines(db, {
      apply: args.apply,
      workspaceId: args.workspaceId,
      writeReport: (current) => writeFile(args.out, JSON.stringify(current, null, 2) + "\n", "utf8"),
    });
    console.log(
      report.mode + " (" + report.state + "): " + report.servicesChecked + " services, " + report.totals.created + " deadlines added, " +
        report.totals.linked + " linked, " + report.totals.redated + " re-dated, " + report.totals.cancelled + " cancelled, " + report.totals.rulesAttached + " rule rows added, " + report.failures.length + " failed, " +
        report.companiesWithYearEndAndNoActiveService.count + " companies with a year end and no active service. Report: " + args.out,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
