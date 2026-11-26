import type { PrismaClient } from "@/generated/prisma/client";

// Rows of one table in the workspace. The table name comes from the migrator's spec list, never from input.
export async function countWorkspaceRows(db: PrismaClient, table: string, workspaceId: string): Promise<number> {
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(table)) throw new Error("Refusing an unsafe table name");
  const rows = await db.$queryRawUnsafe<{ n: bigint | number }[]>(
    'SELECT COUNT(*)::bigint AS n FROM "' + table + '" WHERE "workspaceId" = $1',
    workspaceId,
  );
  return Number(rows[0]?.n ?? 0);
}
