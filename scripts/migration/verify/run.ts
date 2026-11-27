import "dotenv/config";
import { join } from "node:path";
import { parseArgs } from "../migrate/cli/parse-args";
import { splitVerifyArgs } from "./cli/split-verify-args";
import { selectSource } from "../migrate/source/select-source";
import { pickSourceTenant } from "../migrate/source/pick-source-tenant";
import { loadTargetClient } from "../migrate/target/target-client";
import { listMigratorReports } from "./reports/list-migrator-reports";
import { mergeExpectations } from "./reports/merge-expectations";
import { writeVerifyReport } from "./output/write-verify-report";
import { runWorkspaceVerification } from "./run-workspace-verification";

// Usage: npx tsx scripts/migration/verify/run.ts --workspace-slug <slug> [--show-masked]
// --show-masked: mismatches show their values with ID numbers and emails masked (default: length and tag only).
// Checks the made-up fixture database (SOURCE_DATABASE_URL, read only) against the Oakportal database (DATABASE_URL). Never
// writes to either. Real data is verified as part of import-backup.ts.
// Messages name the setting or the rule, never a URL, a key or a secret value.
async function main(): Promise<void> {
  const { showMasked, rest } = splitVerifyArgs(process.argv.slice(2));
  const options = parseArgs(rest);
  if (options.dryRun || options.only !== null) throw new Error("verify takes --workspace-slug only");
  const env = process.env;
  if (!env.ENCRYPTION_KEY) throw new Error("ENCRYPTION_KEY is not set; ID numbers cannot be checked without it");

  const target = await loadTargetClient();
  const { port: source, files } = await selectSource(env);
  try {
    const tenant = await pickSourceTenant(source, env.SOURCE_TENANT_SLUG);
    const reportsDir = join(process.cwd(), "scripts/migration/reports");
    const expectations = mergeExpectations(await listMigratorReports(reportsDir), options.workspaceSlug, tenant.id);
    const report = await runWorkspaceVerification({
      source,
      files,
      target,
      slug: options.workspaceSlug,
      tenantId: tenant.id,
      showMasked,
      expectations,
    });
    const paths = await writeVerifyReport(reportsDir, report);
    const s = report.summary;
    console.log("Tables checked: " + s.tables + ", rows matched: " + s.rowsMatched + ", field rows compared: " + s.fieldRowsCompared);
    console.log("Rows in the recycle bin (review within 30 days): " + s.rowsInBin);
    console.log("Files checked: " + s.fileChecks + ", not checked: " + s.fileNotChecked + ", unexpected findings: " + s.unexpectedFindings);
    console.log("Report: " + paths.md);
    console.log(s.exitCode === 0 ? "Verification passed." : "Verification FAILED: see the report.");
    process.exitCode = s.exitCode;
  } finally {
    await source.close();
    await target.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : "Verification failed");
  process.exitCode = 1;
});
