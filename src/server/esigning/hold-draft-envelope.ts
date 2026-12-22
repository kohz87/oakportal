import { Prisma } from "@/generated/prisma/client";
import { ConflictError } from "@/lib/errors";

// Locks one envelope's row until the transaction ends and refuses one that is no longer a draft, so its documents cannot change while it
// is being sent. Generated documents are locked before it, never after (see lockEnvelopeSources).
export async function holdDraftEnvelope(tx: Pick<Prisma.TransactionClient, "$queryRaw">, workspaceId: string, envelopeId: string): Promise<void> {
  const rows = await tx.$queryRaw<{ status: string }[]>(
    Prisma.sql`SELECT "status" FROM "EsigningEnvelope" WHERE "id" = ${envelopeId} AND "workspaceId" = ${workspaceId} AND "deletedAt" IS NULL FOR UPDATE`,
  );
  if (rows[0]?.status !== "DRAFT") throw new ConflictError("This envelope is no longer a draft. Reload the page.");
}
