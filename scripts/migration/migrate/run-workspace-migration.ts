import type { PrismaClient } from "@/generated/prisma/client";
import type { ModuleName } from "./cli/parse-args";
import { buildMigrationContext } from "./context/build-migration-context";
import type { ModuleResult } from "./context/types";
import { MODULES } from "./modules/registry";
import type { SourceTenant } from "./source/list-source-tenants";
import type { SourceFilesPort, SourcePort } from "./source/source-port";
import { ensureWorkspace, type TargetWorkspace } from "./target/ensure-workspace";

export interface WorkspaceMigrationInput {
  source: SourcePort;
  files: SourceFilesPort | null;
  target: PrismaClient;
  tenant: SourceTenant;
  /** The Oakportal slug for the workspace. */
  slug: string;
  dryRun: boolean;
  only: ModuleName | null;
  /** Called after each module finishes. */
  onModule?: (result: ModuleResult) => void;
  /** Called, and awaited, right after this run creates the workspace (a real run only), before any module runs. */
  onWorkspaceCreated?: (workspaceId: string) => void | Promise<void>;
}

// Copies one Oakcloud workspace into Oakportal: finds or creates the workspace, then runs the modules in dependency order
// with a fresh context. A dry run writes nothing. The caller owns the source and the target client.
export async function runWorkspaceMigration(input: WorkspaceMigrationInput): Promise<{ workspace: TargetWorkspace; results: ModuleResult[] }> {
  const workspace = await ensureWorkspace(input.target, input.slug, input.tenant.name, input.tenant.id, input.dryRun);
  if (workspace.created && !input.dryRun) await input.onWorkspaceCreated?.(workspace.id);
  const ctx = buildMigrationContext({
    source: input.source,
    files: input.files,
    target: input.target,
    workspaceId: workspace.id,
    sourceTenantId: input.tenant.id,
    dryRun: input.dryRun,
    workspaceExisted: workspace.existed,
  });
  const results: ModuleResult[] = [];
  for (const entry of MODULES) {
    if (input.only !== null && input.only !== entry.name) continue;
    const result = await entry.run(ctx);
    results.push(result);
    input.onModule?.(result);
  }
  // One line for every column Oakportal has and Oakcloud has no data for (not a warning per table).
  const last = results[results.length - 1];
  if (last !== undefined && ctx.newColumns.size > 0) {
    last.warnings.push({ module: last.module, table: "", sourceId: null, message: "New in Oakportal, left empty: " + [...ctx.newColumns].sort().join(", ") });
  }
  return { workspace, results };
}
