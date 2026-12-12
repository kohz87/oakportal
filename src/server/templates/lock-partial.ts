import { Prisma } from "@/generated/prisma/client";

// Locks one partial's row until the transaction ends (SELECT ... FOR UPDATE), so two saves that each check the page's
// token and then write cannot both pass: the second waits here, then sees the first one's change. Call it first.
export async function lockPartial(tx: Pick<Prisma.TransactionClient, "$queryRaw">, workspaceId: string, partialId: string): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "TemplatePartial" WHERE "id" = ${partialId} AND "workspaceId" = ${workspaceId} FOR UPDATE`);
}
