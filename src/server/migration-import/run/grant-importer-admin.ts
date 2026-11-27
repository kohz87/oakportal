import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ADMIN_ROLE_NAME } from "@/server/admin-identity/is-admin-role";
import type { OakcloudImportReport } from "../report/import-report-type";

// After a real import, the person who clicked Import now becomes an Admin of each workspace THIS run created, so they can open
// what they imported. A workspace that already existed is never touched: its Admins add the person. The Admin role is the
// workspace's system Admin role (isSystem), never a role that only has that name. Each grant is audited in the new workspace and
// in the importer's current workspace. Returns report lines; a failure is a line too, never an exception.
export async function grantImporterAdmin(importer: Ctx, report: OakcloudImportReport): Promise<string[]> {
  const userId = importer.userId;
  if (userId === null || report.dryRun) return [];
  const lines: string[] = [];
  for (const entry of report.workspaces) {
    const workspaceId = entry.workspaceId;
    if (workspaceId === undefined || entry.modules.length === 0) continue;
    const label = entry.name || entry.slug;
    try {
      const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId, workspaceId } }, select: { id: true } });
      if (member !== null) continue;
      if (entry.created !== true) {
        lines.push("You were not added to " + label + ": it already existed. Ask an Admin of " + label + " to add you.");
        continue;
      }
      const admin = await db.role.findFirst({ where: { workspaceId, name: ADMIN_ROLE_NAME, isSystem: true }, select: { id: true } });
      if (admin === null) {
        lines.push("You were not added to " + label + ": it has no Admin role. Ask an Admin to add you.");
        continue;
      }
      await db.$transaction(async (tx) => {
        await tx.membership.create({ data: { userId, workspaceId, roleId: admin.id, status: "ACTIVE" } });
        const summary = "Added as Admin of the workspace the Oakcloud import created";
        await writeAudit(tx, { ...importer, workspaceId, roleId: admin.id }, { action: "OAKCLOUD_IMPORT_ADMIN_ADDED", resource: "workspace", resourceId: workspaceId, summary });
        await writeAudit(tx, importer, { action: "OAKCLOUD_IMPORT_ADMIN_ADDED", resource: "workspace", resourceId: workspaceId, summary: summary + " (" + label + ")" });
      });
      lines.push("You were added as Admin of " + label + ".");
    } catch {
      lines.push("You could not be added as Admin of " + label + ". Ask an Admin to add you.");
    }
  }
  return lines;
}
