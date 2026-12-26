import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { RecordIds } from "@/lib/templates/clear/clear-types";

const TABLE = { templateIds: Prisma.raw('"DocumentTemplate"'), sectionIds: Prisma.raw('"TemplatePartial"') };

// Puts these in the recycle bin (from null to a time) or takes them out (from that time to null), and gives back the ids it changed. Nothing else of a row changes, its "updated" time
// neither: taken out again it is the row it was. Raw for that reason: the client always writes updatedAt.
export async function setDeletedAt(tx: Pick<ScopedTx, "$queryRaw">, workspaceId: string, kind: keyof RecordIds, ids: readonly string[], from: Date | null, to: Date | null): Promise<string[]> {
  if (ids.length === 0) return [];
  // As text, so that no clock setting of the server or the database comes into it.
  const at = (time: Date | null) => (time ? Prisma.sql`${time.toISOString().slice(0, -1)}::timestamp(3)` : Prisma.sql`NULL`);
  const rows = await tx.$queryRaw<{ id: string }[]>(
    Prisma.sql`UPDATE ${TABLE[kind]} SET "deletedAt" = ${at(to)} WHERE "workspaceId" = ${workspaceId} AND "id" IN (${Prisma.join([...ids])}) AND "deletedAt" IS NOT DISTINCT FROM ${at(from)} RETURNING "id"`,
  );
  return rows.map((row) => row.id);
}
