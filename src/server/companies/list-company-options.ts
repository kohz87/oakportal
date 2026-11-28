import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { paletteCompanies } from "@/server/shell/palette-companies";

export type CompanyChoice = { value: string; label: string };

// How many suggestions a company picker lists at once; the rest is reached by typing.
export const COMPANY_CHOICE_LIMIT = 20;

// Id and name only, for a type-ahead company picker. With text it ranks like the search palette (name or UEN first, then
// former names, officers, addresses). Without text it lists the companies in includeIds (the one already chosen) first,
// so the selected value never goes missing, then the first names. Needs companies:read; stays in the workspace.
export async function listCompanyOptions(
  ctx: Ctx,
  input: { search?: string; includeIds?: readonly string[]; limit?: number } = {},
): Promise<CompanyChoice[]> {
  await requirePermission(ctx, "companies", "read");
  const limit = Math.min(Math.max(1, input.limit ?? COMPANY_CHOICE_LIMIT), 50);
  const search = (input.search ?? "").trim().slice(0, 100);
  const ids = [...new Set((input.includeIds ?? []).filter(Boolean))].slice(0, 200);
  const scoped = getScopedDb(ctx);
  const chosen = ids.length ? await scoped.company.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true }, orderBy: [{ name: "asc" }, { id: "asc" }] }) : [];
  const found = search
    ? await paletteCompanies(ctx, search, limit)
    : await scoped.company.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: [{ name: "asc" }, { id: "asc" }], take: limit });
  if (search) return found.map((row) => ({ value: row.id, label: row.name }));
  const seen = new Set(chosen.map((row) => row.id));
  return [...chosen, ...found.filter((row) => !seen.has(row.id))].map((row) => ({ value: row.id, label: row.name }));
}
