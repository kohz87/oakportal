import { db } from "@/lib/db/client";

// Every workspace, suspended ones included. WorkspaceStatus has only ACTIVE and SUSPENDED (no deleted or purged state), and a
// suspended workspace still holds drafts and uploads that must expire.
export async function listAllWorkspaceIds(): Promise<string[]> {
  const rows = await db.workspace.findMany({ select: { id: true }, orderBy: { createdAt: "asc" } });
  return rows.map((row) => row.id);
}
