import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ADMIN_ROLE_NAME } from "@/server/admin-identity/is-admin-role";

// Makes one person an Admin of one workspace an import created: the workspace's system Admin role (isSystem), never a role that
// only has that name. Audited in the workspace and in the acting importer's current workspace. A person who already has a membership
// there is left alone (returns null). Returns the report line, or null; a failure is a line too, never an exception.
export async function grantAdminInWorkspace(actor: Ctx, userId: string, workspaceId: string, label: string, self: boolean): Promise<string | null> {
  const who = self ? "You were" : "The person who ran the earlier import of this backup was";
  const couldNot = (self ? "You were" : "The person who ran the earlier import was") + " not added to " + label;
  try {
    const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId, workspaceId } }, select: { id: true } });
    if (member !== null) return null;
    const admin = await db.role.findFirst({ where: { workspaceId, name: ADMIN_ROLE_NAME, isSystem: true }, select: { id: true } });
    if (admin === null) return couldNot + ": it has no Admin role. Ask an Admin to add " + (self ? "you" : "them") + ".";
    await db.$transaction(async (tx) => {
      await tx.membership.create({ data: { userId, workspaceId, roleId: admin.id, status: "ACTIVE" } });
      const summary = "Added as Admin of the workspace the Oakcloud import created";
      await writeAudit(tx, { ...actor, workspaceId, roleId: admin.id }, { action: "OAKCLOUD_IMPORT_ADMIN_ADDED", resource: "workspace", resourceId: workspaceId, summary });
      await writeAudit(tx, actor, { action: "OAKCLOUD_IMPORT_ADMIN_ADDED", resource: "workspace", resourceId: workspaceId, summary: summary + " (" + label + ")" });
    });
    return who + " added as Admin of " + label + ".";
  } catch {
    return (self ? "You could not be added" : "The person who ran the earlier import could not be added") + " as Admin of " + label + ". Ask an Admin to add " + (self ? "you" : "them") + ".";
  }
}
