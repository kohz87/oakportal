import { db } from "@/lib/db/client";

export type WorkspaceFirm = { name: string; address: string | null; uen: string | null };

// The firm details documents show: the workspace name, address and UEN. Empty name when the workspace is gone.
export async function getWorkspaceFirm(workspaceId: string): Promise<WorkspaceFirm> {
  const row = await db.workspace.findUnique({ where: { id: workspaceId }, select: { name: true, firmAddress: true, firmUen: true } });
  return { name: row?.name ?? "", address: row?.firmAddress ?? null, uen: row?.firmUen ?? null };
}
