import type { PrismaClient } from "@/generated/prisma/client";
import type { SourceTenant } from "../source/list-source-tenants";

// Asked once per workspace of the backup that already exists in Oakportal. Returns true when the person who clicked Import may write into it.
export type AuthoriseExistingWorkspace = (workspaceId: string) => Promise<boolean>;

// H7: before a real run writes anything, every target workspace that already exists (found by slug or by the Oakcloud tenant id,
// as ensureWorkspace does) must be one the importer is an active Admin of. Returns one blocker line per refused workspace.
export async function refuseUnauthorisedWorkspaces(
  target: PrismaClient,
  tenants: readonly SourceTenant[],
  authorise: AuthoriseExistingWorkspace,
): Promise<string[]> {
  const blockers: string[] = [];
  for (const tenant of tenants) {
    const found = await target.workspace.findFirst({ where: { OR: [{ slug: tenant.slug }, { id: tenant.id }] }, select: { id: true } });
    if (found === null) continue;
    if (!(await authorise(found.id))) {
      blockers.push(
        "Workspace " + (tenant.name || tenant.slug) + " already exists in Oakportal and you are not an active Admin of it. Nothing was imported. Ask an Admin of that workspace to run the import.",
      );
    }
  }
  return blockers;
}
