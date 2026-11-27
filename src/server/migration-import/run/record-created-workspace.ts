import { asJsonValue } from "./as-json-value";
import { db } from "@/lib/db/client";
import { parseCreatedWorkspaces } from "./created-workspace-entry";

// Writes "this import created this workspace, run by this person" on the import row, right after the engine creates the workspace.
// A later run of the same backup reads it (see findEarlierImporter). A failed write is ignored: the run's own report still knows the workspace.
export async function recordCreatedWorkspace(importId: string, workspaceId: string, createdById: string): Promise<void> {
  try {
    await db.$transaction(async (tx) => {
      const row = await tx.oakcloudImport.findUnique({ where: { id: importId }, select: { createdWorkspaces: true } });
      if (row === null) return;
      const entries = parseCreatedWorkspaces(row.createdWorkspaces).filter((entry) => entry.workspaceId !== workspaceId);
      entries.push({ workspaceId, createdById });
      await tx.oakcloudImport.update({ where: { id: importId }, data: { createdWorkspaces: asJsonValue(entries) } });
    });
  } catch {
    // Ignored on purpose, see above.
  }
}
