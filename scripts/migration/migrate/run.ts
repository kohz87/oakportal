import "dotenv/config";
import { join } from "node:path";
import { parseArgs } from "./cli/parse-args";
import { selectSource } from "./source/select-source";
import { pickSourceTenant } from "./source/pick-source-tenant";
import { loadTargetClient } from "./target/target-client";
import { runWorkspaceMigration } from "./run-workspace-migration";
import { buildReport } from "./report/build-report";
import { writeReport } from "./report/write-report";

// Usage: npx tsx scripts/migration/migrate/run.ts --workspace-slug <slug> [--dry-run] [--only <module>]
// This reads the made-up fixture database (SOURCE_DATABASE_URL, read only) and nothing else; real data comes in through
// import-backup.ts. The target is the app's DATABASE_URL. Never print a URL.
async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const env = process.env;
  if (!env.ENCRYPTION_KEY) throw new Error("ENCRYPTION_KEY is not set; ID numbers cannot be encrypted without it");

  const target = await loadTargetClient();
  const { port: source, files } = await selectSource(env);
  try {
    const tenant = await pickSourceTenant(source, env.SOURCE_TENANT_SLUG);
    if (files === null) console.warn("SOURCE_UPLOADS_DIR is not set: files will not be copied.");
    const { workspace, results } = await runWorkspaceMigration({
      source,
      files,
      target,
      tenant,
      slug: options.workspaceSlug,
      dryRun: options.dryRun,
      only: options.only,
      onModule: (r) => console.log(`${r.module}: read ${r.read}, written ${r.written}, skipped ${r.skipped}, warnings ${r.warnings.length}`),
    });
    const report = buildReport(
      { dryRun: options.dryRun, workspace: { slug: options.workspaceSlug, id: workspace.id, created: workspace.created }, sourceTenantId: tenant.id },
      results,
    );
    const paths = await writeReport(join(process.cwd(), "scripts/migration/reports"), report);
    console.log(`Report: ${paths.md}`);
  } finally {
    await source.close();
    await target.$disconnect();
  }
}

main().catch((err: unknown) => {
  // Messages name the setting or the rule, never a URL.
  console.error(err instanceof Error ? err.message : "Migration failed");
  process.exitCode = 1;
});
