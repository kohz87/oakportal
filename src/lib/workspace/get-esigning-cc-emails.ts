import { db } from "@/lib/db/client";

// The addresses that always get a copy of a new envelope. Workspace is an identity table, so the raw client is used (like get-workspace-firm.ts). Missing workspace: none.
export async function getEsigningCcEmails(workspaceId: string): Promise<string[]> {
  const row = await db.workspace.findUnique({ where: { id: workspaceId }, select: { esigningCcEmails: true } });
  return row?.esigningCcEmails ?? [];
}
