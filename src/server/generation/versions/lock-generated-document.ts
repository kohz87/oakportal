import { Prisma } from "@/generated/prisma/client";

// Locks one generated document's row until the transaction ends (SELECT ... FOR UPDATE), as lockTemplate does for a template: version
// numbers are given out under it, so two saves at the same moment never take the same one. Call it first.
export async function lockGeneratedDocument(tx: Pick<Prisma.TransactionClient, "$queryRaw">, workspaceId: string, documentId: string): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "GeneratedDocument" WHERE "id" = ${documentId} AND "workspaceId" = ${workspaceId} FOR UPDATE`);
}
