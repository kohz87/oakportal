import type { Prisma, PrismaClient } from "@/generated/prisma/client";

// The storage keys of the workspace's local files, read from StoredFile. Other providers keep their bytes elsewhere and are not touched here.
export async function readPurgeFileKeys(db: PrismaClient | Prisma.TransactionClient, workspaceId: string): Promise<string[]> {
  const rows = await db.$queryRawUnsafe<{ key: string }[]>(
    'SELECT "storageKey" AS key FROM "StoredFile" WHERE "workspaceId" = $1 AND "provider" = \'local\'',
    workspaceId,
  );
  return rows.map((r) => r.key);
}
