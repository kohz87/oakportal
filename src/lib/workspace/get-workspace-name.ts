import { db } from "@/lib/db/client";

// The display name of one workspace (the firm name shown on documents). Empty when the workspace is gone.
export async function getWorkspaceName(workspaceId: string): Promise<string> {
  const row = await db.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } });
  return row?.name ?? "";
}
