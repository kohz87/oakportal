import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import type { OakcloudImportReport } from "../report/import-report-type";

// After a real import, the person who started it becomes an Admin of each workspace it filled, if they are not a member yet
// (imported users are the Admins there, so the importer would otherwise never see the data). Uses the workspace's Admin role,
// writes an audit entry in that workspace and returns report lines ("You were added as Admin of X"). A failure is a line too,
// never an exception: the import itself has already succeeded.
export async function grantImporterAdmin(startedById: string | null, report: OakcloudImportReport): Promise<string[]> {
  if (startedById === null || report.dryRun) return [];
  const lines: string[] = [];
  for (const entry of report.workspaces) {
    if (entry.workspaceId === undefined || entry.modules.length === 0) continue;
    const label = entry.name || entry.slug;
    try {
      const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId: startedById, workspaceId: entry.workspaceId } }, select: { id: true } });
      if (member !== null) continue;
      const admin = await db.role.findFirst({ where: { workspaceId: entry.workspaceId, name: "Admin" }, select: { id: true } });
      if (admin === null) {
        lines.push("You were not added to " + label + ": it has no Admin role. Ask an Admin to add you.");
        continue;
      }
      await db.$transaction(async (tx) => {
        await tx.membership.create({ data: { userId: startedById, workspaceId: entry.workspaceId as string, roleId: admin.id, status: "ACTIVE" } });
        await writeAudit(
          tx,
          { userId: startedById, workspaceId: entry.workspaceId as string, roleId: admin.id, actor: "person", channel: "portal" },
          { action: "OAKCLOUD_IMPORT_ADMIN_ADDED", resource: "workspace", resourceId: entry.workspaceId, summary: "Added as Admin of the workspace the Oakcloud import filled" },
        );
      });
      lines.push("You were added as Admin of " + label + ".");
    } catch {
      lines.push("You could not be added as Admin of " + label + ". Ask an Admin to add you.");
    }
  }
  return lines;
}
