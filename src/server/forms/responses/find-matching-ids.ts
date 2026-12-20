import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { EXPORT_ROW_LIMIT } from "@/server/forms/export/export-row-limit";

// The ids of the responses a where-piece matches, newest first, and the total. A page gives one slice; null gives every match, capped at
// the export's limit (5000, or the cap given). The total always counts every match.
export async function findMatchingIds(
  ctx: Ctx,
  where: Prisma.Sql,
  page: { offset: number; limit: number } | null,
  cap: number = EXPORT_ROW_LIMIT,
): Promise<{ ids: string[]; total: number }> {
  const db = getScopedDb(ctx);
  const order = Prisma.sql`ORDER BY s."submittedAt" DESC, s."id" DESC`;
  const rows =
    page === null
      ? await db.$queryRaw<{ id: string }[]>(Prisma.sql`SELECT s."id" ${where} ${order} LIMIT ${cap}`)
      : await db.$queryRaw<{ id: string }[]>(Prisma.sql`SELECT s."id" ${where} ${order} LIMIT ${page.limit} OFFSET ${page.offset}`);
  const counted = await db.$queryRaw<{ n: number }[]>(Prisma.sql`SELECT COUNT(*)::int AS n ${where}`);
  return { ids: rows.map((row) => row.id), total: counted[0]?.n ?? 0 };
}
