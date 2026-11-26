import { db } from "@/lib/db/client";

// The ids of every ACTIVE workspace. For background jobs that work one workspace at a time.
export async function listActiveWorkspaceIds(): Promise<string[]> {
  const rows = await db.workspace.findMany({ where: { status: "ACTIVE" }, select: { id: true }, orderBy: { createdAt: "asc" } });
  return rows.map((row) => row.id);
}
