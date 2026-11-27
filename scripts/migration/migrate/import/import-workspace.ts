import type { PrismaClient } from "@/generated/prisma/client";
import { isWorkspaceSlug } from "../cli/is-workspace-slug";
import type { OakcloudImportWorkspaceReport } from "../report/oakcloud-import-report";
import { runWorkspaceMigration } from "../run-workspace-migration";
import type { SourceTenant } from "../source/list-source-tenants";
import type { SourceFilesPort, SourcePort } from "../source/source-port";
import type { MigratedWorkspace } from "./migrated-workspace";
import { safeReason } from "./safe-reason";
import { toModuleReports } from "./to-module-reports";

export interface ImportWorkspaceInput {
  source: SourcePort;
  files: SourceFilesPort | null;
  target: PrismaClient;
  tenant: SourceTenant;
  dryRun: boolean;
  blockers: string[];
  onModuleDone: () => void;
  // Told right after this run creates the workspace, so "created by this import" survives a module failing later.
  onWorkspaceCreated?: (workspaceId: string) => void | Promise<void>;
}

// Copies one workspace of the backup. A problem is added to the blockers and leaves this workspace unverified; the other
// workspaces carry on. Returns the report entry, and the workspace when it can be verified.
export async function importWorkspace(
  input: ImportWorkspaceInput,
): Promise<{ entry: OakcloudImportWorkspaceReport; migrated: MigratedWorkspace | null }> {
  const { tenant } = input;
  const entry: OakcloudImportWorkspaceReport = { id: tenant.id, name: tenant.name, slug: tenant.slug, modules: [] };
  if (!isWorkspaceSlug(tenant.slug)) {
    input.blockers.push("Workspace " + tenant.id + ": its slug is not valid in Oakportal (lower case letters, digits and dashes); not imported.");
    return { entry, migrated: null };
  }
  try {
    const { workspace, results } = await runWorkspaceMigration({
      source: input.source,
      files: input.files,
      target: input.target,
      tenant,
      slug: tenant.slug,
      dryRun: input.dryRun,
      only: null,
      onModule: input.onModuleDone,
      onWorkspaceCreated: async (workspaceId) => {
        // The entry keeps the workspace even when a module throws later, so the importer is still granted Admin of it.
        entry.workspaceId = workspaceId;
        entry.created = true;
        entry.existed = false;
        await input.onWorkspaceCreated?.(workspaceId);
      },
    });
    entry.slug = workspace.slug;
    entry.workspaceId = workspace.id;
    entry.created = workspace.created;
    entry.existed = workspace.existed;
    entry.modules = toModuleReports(results);
    return { entry, migrated: { tenant, slug: workspace.slug, results } };
  } catch (error) {
    input.blockers.push("Workspace " + tenant.slug + ": the import stopped (" + safeReason(error) + "). Fix the cause and run the import again; it is safe to repeat.");
    return { entry, migrated: null };
  }
}
