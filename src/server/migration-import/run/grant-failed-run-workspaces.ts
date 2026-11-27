import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { grantAdminInWorkspace } from "./grant-admin-in-workspace";

// For a run that ended without a report (it failed after creating workspaces): the importer still becomes Admin of each
// workspace the run created, so a workspace is never left that nobody can open. Returns report lines; never throws.
export async function grantFailedRunWorkspaces(importer: Ctx, workspaceIds: readonly string[]): Promise<string[]> {
  if (importer.userId === null) return [];
  const lines: string[] = [];
  for (const workspaceId of workspaceIds) {
    try {
      const found = await db.workspace.findUnique({ where: { id: workspaceId }, select: { name: true, slug: true } });
      const line = await grantAdminInWorkspace(importer, importer.userId, workspaceId, found?.name || found?.slug || workspaceId, true);
      if (line !== null) lines.push(line);
    } catch {
      lines.push("You could not be added as Admin of a workspace the failed import created. Ask an Admin to add you.");
    }
  }
  return lines;
}
