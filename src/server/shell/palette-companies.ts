import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { buildCompanyWhere } from "@/server/companies/company-filter-where";
import { escapeLike } from "@/lib/db/escape-like";

// Up to `limit` companies for the search palette, ranked in the database: first those whose own name or UEN contains the
// text (by name), then, only if room is left, those that matched on a former name, officer or address. Each step is a
// LIMITed query, so a keystroke reads a handful of rows. Needs companies:read and stays inside the workspace.
export async function paletteCompanies(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const select = { id: true, name: true, uen: true } as const;
  const orderBy = [{ name: "asc" }, { id: "asc" }] as const;
  const own = await scoped.company.findMany({
    where: { deletedAt: null, OR: [{ name: { contains: escapeLike(search), mode: "insensitive" } }, { uen: { contains: escapeLike(search), mode: "insensitive" } }] },
    orderBy: [...orderBy],
    take: limit,
    select,
  });
  if (own.length >= limit) return own;
  const side = await buildCompanyWhere(ctx, { search });
  const rest = await scoped.company.findMany({
    where: { AND: [side, { id: { notIn: own.map((row) => row.id) } }] },
    orderBy: [...orderBy],
    take: limit - own.length,
    select,
  });
  return [...own, ...rest];
}
