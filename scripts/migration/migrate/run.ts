import "dotenv/config";
import { resolve, join } from "node:path";
import { parseArgs } from "./cli/parse-args";
import { assertSafeSourceUrl } from "./source/source-url-guard";
import { openSourceConnection } from "./source/source-connection";
import { pickSourceTenant } from "./source/pick-source-tenant";
import { loadTargetClient } from "./target/target-client";
import { ensureWorkspace } from "./target/ensure-workspace";
import type { MigrationContext, ModuleResult } from "./context/types";
import { MODULES } from "./modules/registry";
import { scopeModels } from "./modules/scope-models";
import { buildReport } from "./report/build-report";
import { writeReport } from "./report/write-report";

// Usage: npx tsx scripts/migration/migrate/run.ts --workspace-slug <slug> [--dry-run] [--only <module>]
// The source is SOURCE_DATABASE_URL (read only); the target is the app's DATABASE_URL. Never print a URL.
async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const env = process.env;
  const sourceConfig = assertSafeSourceUrl(env.SOURCE_DATABASE_URL, env);
  if (!env.ENCRYPTION_KEY) throw new Error("ENCRYPTION_KEY is not set; ID numbers cannot be encrypted without it");
  const uploadsDir = env.SOURCE_UPLOADS_DIR ? resolve(env.SOURCE_UPLOADS_DIR) : null;

  const target = await loadTargetClient();
  const source = await openSourceConnection(sourceConfig);
  try {
    const tenant = await pickSourceTenant(source, env.SOURCE_TENANT_SLUG);
    const workspace = await ensureWorkspace(target, options.workspaceSlug, tenant.name, tenant.id, options.dryRun);
    const ctx: MigrationContext = {
      source,
      target,
      workspaceId: workspace.id,
      sourceTenantId: tenant.id,
      dryRun: options.dryRun,
      runAt: new Date(),
      uploadsDir,
      sourceEncryptionKey: env.SOURCE_ENCRYPTION_KEY ? env.SOURCE_ENCRYPTION_KEY : null,
      copied: new Map(),
      seenUnique: new Map(),
      warnings: [],
      columnCache: new Map(),
      enumCache: new Map(),
      reported: new Set(),
      scope: scopeModels(),
      parentCache: new Map(),
      liveAccountCodes: new Set(),
      codeCounters: new Map(),
    };
    if (uploadsDir === null) console.warn("SOURCE_UPLOADS_DIR is not set: files will not be copied.");
    if (ctx.sourceEncryptionKey === null) console.warn("SOURCE_ENCRYPTION_KEY is not set: connectors will not be migrated.");

    const results: ModuleResult[] = [];
    for (const entry of MODULES) {
      if (options.only !== null && options.only !== entry.name) continue;
      const result = await entry.run(ctx);
      results.push(result);
      console.log(`${entry.name}: read ${result.read}, written ${result.written}, skipped ${result.skipped}, warnings ${result.warnings.length}`);
    }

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
