import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { escapeLike } from "@/lib/db/escape-like";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { searchSsicCodesSchema } from "./schemas";

// Active codes for the company form's picker. Ranking: the code starts with the query, then the code contains it, then
// the description contains it. Reads need companies read, not catalog read, so an editor who cannot maintain the list can
// still pick a code.
export async function searchSsicCodes(ctx: Ctx, input: unknown): Promise<{ code: string; description: string }[]> {
  const { q, limit } = parseOrThrow(searchSsicCodesSchema, input);
  await requirePermission(ctx, "companies", "read");
  const term = q.toLowerCase();
  const matchWhere: Prisma.SsicCodeWhereInput = term
    ? { OR: [{ code: { contains: escapeLike(term) } }, { description: { contains: escapeLike(term), mode: "insensitive" } }] }
    : {};
  // Enough candidates to rank well; a query that matches more than this ranks the first ones by code.
  const found = await getScopedDb(ctx).ssicCode.findMany({
    where: { archivedAt: null, ...matchWhere },
    orderBy: { code: "asc" },
    take: 500,
    select: { code: true, description: true },
  });
  if (!term) return found.slice(0, limit);
  const rank = (row: { code: string; description: string }): number => {
    if (row.code.startsWith(term)) return 0;
    if (row.code.includes(term)) return 1;
    return 2;
  };
  return found
    .map((row, index) => ({ row, index, rank: rank(row) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.row);
}
