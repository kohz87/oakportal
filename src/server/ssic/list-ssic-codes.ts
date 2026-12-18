import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { escapeLike } from "@/lib/db/escape-like";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listSsicCodesSchema } from "./schemas";

export type SsicRow = { id: string; code: string; description: string; archived: boolean };

export type SsicListPage = {
  rows: SsicRow[];
  total: number;
  activeCount: number;
  archivedCount: number;
  page: number;
  pageSize: number;
};

// Lists the workspace's SSIC codes for the Setup page: one view (active or archived), a search over code and
// description, ordered by code. The counts for both views ignore the search.
export async function listSsicCodes(ctx: Ctx, input: unknown): Promise<SsicListPage> {
  const { search, show, page, pageSize } = parseOrThrow(listSsicCodesSchema, input);
  await requirePermission(ctx, "catalog", "read");
  const db = getScopedDb(ctx);
  const term = search ? escapeLike(search) : "";
  const viewWhere: Prisma.SsicCodeWhereInput = show === "archived" ? { archivedAt: { not: null } } : { archivedAt: null };
  const searchWhere: Prisma.SsicCodeWhereInput = term
    ? { OR: [{ code: { startsWith: term } }, { description: { contains: term, mode: "insensitive" } }] }
    : {};
  const where: Prisma.SsicCodeWhereInput = { AND: [viewWhere, searchWhere] };
  const [total, activeCount, archivedCount, found] = await Promise.all([
    db.ssicCode.count({ where }),
    db.ssicCode.count({ where: { archivedAt: null } }),
    db.ssicCode.count({ where: { archivedAt: { not: null } } }),
    db.ssicCode.findMany({ where, orderBy: { code: "asc" }, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  const rows = found.map((row) => ({
    id: row.id,
    code: row.code,
    description: row.description,
    archived: row.archivedAt !== null,
  }));
  return { rows, total, activeCount, archivedCount, page, pageSize };
}
