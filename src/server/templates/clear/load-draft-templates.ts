import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";

// The templates of each saved draft of a batch, for counting: whose draft it is and what is in it are not read.
export async function loadDraftTemplates(tx: Pick<ScopedTx, "$queryRaw">, workspaceId: string): Promise<string[][]> {
  const rows = await tx.$queryRaw<{ ids: unknown }[]>(Prisma.sql`SELECT "state"->'templateIds' AS "ids" FROM "GenerationWizardDraft" WHERE "workspaceId" = ${workspaceId}`);
  return rows.map(({ ids }) => (Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []));
}
