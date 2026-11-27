import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { OakcloudImportReport } from "../report/import-report-type";
import { findEarlierImporter } from "./find-earlier-importer";
import { workspaceHasActiveAdmin } from "./workspace-has-active-admin";
import { grantAdminInWorkspace } from "./grant-admin-in-workspace";

// After a real import, the person who clicked Import now becomes an Admin of each workspace THIS run created (also one whose
// module failed part way: the entry keeps the workspace), so they can open what they imported. A workspace that already existed is
// never touched, with one exception: when options.backupSha256 is given and an earlier import row of the same backup (not options.importId, the
// current row) recorded that it created that workspace, the person recorded as its creator is made Admin, and only when the workspace has no active
// Admin. The person clicking now is never granted there: they are told to ask an Admin. Otherwise its Admins add the person.
// Each grant is audited in the new workspace and in the importer's current workspace. Returns report lines; a failure is a line too,
// never an exception.
export async function grantImporterAdmin(importer: Ctx, report: OakcloudImportReport, options: { backupSha256?: string; importId?: string } = {}): Promise<string[]> {
  const userId = importer.userId;
  if (userId === null || report.dryRun) return [];
  const lines: string[] = [];
  for (const entry of report.workspaces) {
    const workspaceId = entry.workspaceId;
    if (workspaceId === undefined) continue;
    const label = entry.name || entry.slug;
    try {
      if (entry.created === true) {
        const line = await grantAdminInWorkspace(importer, userId, workspaceId, label, true);
        if (line !== null) lines.push(line);
        continue;
      }
      const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId, workspaceId } }, select: { id: true } });
      if (member !== null) continue;
      const earlier = options.backupSha256 === undefined ? null : await findEarlierImporter(options.backupSha256, workspaceId, options.importId);
      if (earlier !== null && !(await workspaceHasActiveAdmin(workspaceId))) {
        const line = await grantAdminInWorkspace(importer, earlier, workspaceId, label, earlier === userId);
        if (line !== null) lines.push(line);
        if (earlier === userId) continue;
      }
      lines.push("You were not added to " + label + ": it already existed. Ask an Admin of " + label + " to add you.");
    } catch {
      lines.push("You could not be added as Admin of " + label + ". Ask an Admin to add you.");
    }
  }
  return lines;
}
