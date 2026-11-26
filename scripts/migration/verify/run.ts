import "dotenv/config";
import { join, resolve } from "node:path";
import { parseArgs } from "../migrate/cli/parse-args";
import { splitVerifyArgs } from "./cli/split-verify-args";
import { openSourceConnection } from "../migrate/source/source-connection";
import { pickSourceTenant } from "../migrate/source/pick-source-tenant";
import { assertSafeSourceUrl } from "../migrate/source/source-url-guard";
import { loadTargetClient } from "../migrate/target/target-client";
import { buildVerifyContext } from "./context/build-verify-context";
import { loadTargetWorkspace } from "./context/load-target-workspace";
import { allTableSpecs } from "./specs/all-table-specs";
import { listMigratorReports } from "./reports/list-migrator-reports";
import { mergeExpectations } from "./reports/merge-expectations";
import { loadLiveAccountCodes } from "./target/load-live-account-codes";
import { verifyTable } from "./table/verify-table";
import { verifyMemberships } from "./table/verify-memberships";
import { buildVerifyReport } from "./output/build-verify-report";
import { writeVerifyReport } from "./output/write-verify-report";
import type { TableVerification } from "./types";

// Usage: npx tsx scripts/migration/verify/run.ts --workspace-slug <slug> [--show-masked]
// --show-masked: mismatches show their values with ID numbers and emails masked (default: length and tag only).
// Reads the source (SOURCE_DATABASE_URL, read only) and the Oakportal database (DATABASE_URL). Never writes to either.
// Messages name the setting or the rule, never a URL, a key or a secret value.
async function main(): Promise<void> {
  const { showMasked, rest } = splitVerifyArgs(process.argv.slice(2));
  const options = parseArgs(rest);
  if (options.dryRun || options.only !== null) throw new Error("verify takes --workspace-slug only");
  const env = process.env;
  const sourceConfig = assertSafeSourceUrl(env.SOURCE_DATABASE_URL, env);
  if (!env.ENCRYPTION_KEY) throw new Error("ENCRYPTION_KEY is not set; ID numbers cannot be checked without it");
  const uploadsDir = env.SOURCE_UPLOADS_DIR ? resolve(env.SOURCE_UPLOADS_DIR) : null;

  const target = await loadTargetClient();
  const source = await openSourceConnection(sourceConfig);
  try {
    const tenant = await pickSourceTenant(source, env.SOURCE_TENANT_SLUG);
    const workspace = await loadTargetWorkspace(target, options.workspaceSlug, tenant.id);
    const sourceEncryptionKey = env.SOURCE_ENCRYPTION_KEY ? env.SOURCE_ENCRYPTION_KEY : null;
    const ctx = buildVerifyContext({ source, target, workspaceId: workspace.id, sourceTenantId: tenant.id, uploadsDir, sourceEncryptionKey, showMasked });
    for (const code of await loadLiveAccountCodes(source, tenant.id)) ctx.liveAccountCodes.add(code);

    const reportsDir = join(process.cwd(), "scripts/migration/reports");
    const expectations = mergeExpectations(await listMigratorReports(reportsDir), options.workspaceSlug, tenant.id);
    const tables: TableVerification[] = [];
    for (const { module, spec } of allTableSpecs()) {
      tables.push(await verifyTable(ctx, module, spec, expectations.get(spec.label ?? spec.target) ?? null));
    }
    tables.push(await verifyMemberships(ctx, expectations.get("Membership") ?? null));

    const report = buildVerifyReport({
      generatedAt: new Date().toISOString(),
      slug: options.workspaceSlug,
      workspaceId: workspace.id,
      sourceTenantId: tenant.id,
      tables,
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
