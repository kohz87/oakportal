import "dotenv/config";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { forceNotImportedAllowed } from "./lib/force-not-imported-allowed";
import { isOakcloudTenantId } from "./lib/is-oakcloud-tenant-id";
import { purgeFormatReport } from "./lib/purge-format-report";
import { purgeWorkspaceRun } from "./lib/purge-workspace-run";
import { parsePurgeWorkspaceArgs } from "./purge-workspace-args";
import { loadTargetClient } from "../migrate/target/target-client";

// Removes one imported workspace completely (every row of every table, its people who belong nowhere else, and its stored
// files) so an Oakcloud import can be redone from scratch. The workspace must have come from an Oakcloud import.
// Usage: npx tsx scripts/migration/repair/purge-workspace.ts --workspace <slug> --dry-run
//        npx tsx scripts/migration/repair/purge-workspace.ts --workspace <slug> --yes [--audit-workspace <slug>]
// When the import entry that proves the workspace came from an import was deleted, the operator can pass
// --confirm-workspace-id <the workspace's id> instead; it must match exactly and must have the UUID shape of an Oakcloud tenant id
// (native workspaces have other ids and can never be purged this way).
// It takes the install-wide import lock, deletes in one transaction, and prints counts per table only.
async function main(): Promise<void> {
  const options = parsePurgeWorkspaceArgs(process.argv.slice(2));
  if (options.forceNotImported && !forceNotImportedAllowed(process.env)) throw new Error("--force-not-imported is for tests on a test database only.");
  if (options.confirmWorkspaceId !== null && !isOakcloudTenantId(options.confirmWorkspaceId)) {
    throw new Error("--confirm-workspace-id only takes the id of an imported workspace (an Oakcloud tenant id, a UUID). This workspace id is not one.");
  }
  const db = await loadTargetClient();
  try {
    let auditWorkspaceId: string | null = null;
    if (options.auditWorkspaceSlug !== null) {
      const chosen = await db.workspace.findUnique({ where: { slug: options.auditWorkspaceSlug }, select: { id: true } });
      if (chosen === null) throw new Error("No workspace has the slug given for --audit-workspace.");
      auditWorkspaceId = chosen.id;
    }
    let operatorConfirmed = false;
    if (options.confirmWorkspaceId !== null) {
      const target = await db.workspace.findUnique({ where: { slug: options.workspaceSlug }, select: { id: true } });
      if (target === null || target.id !== options.confirmWorkspaceId) throw new Error("--confirm-workspace-id does not match that workspace.");
      operatorConfirmed = true;
    }
    const report = await purgeWorkspaceRun(db, {
      workspaceSlug: options.workspaceSlug,
      dryRun: options.dryRun,
      forceNotImported: options.forceNotImported || operatorConfirmed,
      reportsDir: resolve(dirname(fileURLToPath(import.meta.url)), "../reports"),
      auditWorkspaceId,
    });
    for (const line of purgeFormatReport(report)) console.log(line);
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : "Purge failed");
  process.exitCode = 1;
});
