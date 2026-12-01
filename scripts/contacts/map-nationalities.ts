import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { db } from "../../src/lib/db/client";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";
import { buildNationalityReport } from "./lib/build-nationality-report";
import { NATIONALITY_USAGE, parseNationalityArgs } from "./lib/parse-nationality-args";

// Dry run only. Reads every live contact's saved nationality, works out which country each one stands for, and writes the
// contact ids with the proposed country, the mapping and the text that matches nothing to --out for a person to check.
// It never changes a contact. Applying the mapping is a separate step, after the report has been read.
async function main(): Promise<void> {
  if (process.argv.includes("--help")) {
    console.log(NATIONALITY_USAGE);
    return;
  }
  const args = parseNationalityArgs(process.argv.slice(2));
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set. Add it to the app .env file first.");
  assertOakportalDatabaseUrl(databaseUrl);
  try {
    const rows = await db.contact.findMany({
      where: { deletedAt: null, ...(args.workspaceId ? { workspaceId: args.workspaceId } : {}) },
      select: { id: true, nationality: true },
      orderBy: { id: "asc" },
    });
    const report = buildNationalityReport(rows);
    await writeFile(args.out, JSON.stringify(report, null, 2) + "\n", "utf8");
    console.log(
      "dry-run: " + report.contactsChecked + " contacts, " + report.changes.length + " would change, " + report.alreadyCountries + " already a country, " +
        report.blank + " blank, " + report.unmapped.length + " texts match no country. Report: " + args.out,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
