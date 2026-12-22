import { Prisma } from "@/generated/prisma/client";

// Locks one template's row until the transaction ends (SELECT ... FOR UPDATE), as lockPartial does for a partial: of two saves at the
// same moment the second waits here, then sees the first one's version. Call it first.
export async function lockTemplate(tx: Pick<Prisma.TransactionClient, "$queryRaw">, workspaceId: string, templateId: string): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "DocumentTemplate" WHERE "id" = ${templateId} AND "workspaceId" = ${workspaceId} FOR UPDATE`);
}
