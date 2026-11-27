import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { escapeLike } from "@/lib/db/escape-like";

export type CompanyFilters = {
  search?: string;
  ownerUserId?: string;
  companyId?: string;
  includeDeleted?: boolean;
};

// Builds the where clause for company lists. Search matches name, UEN, the current former-name field, every former
// name in CompanyFormerName, the name of any officer and the current registered address. Related rows are looked up
// first, then matched by id.
export async function buildCompanyWhere(ctx: Ctx, filters: CompanyFilters): Promise<Prisma.CompanyWhereInput> {
  const where: Prisma.CompanyWhereInput = {};
  if (!filters.includeDeleted) where.deletedAt = null;
  if (filters.ownerUserId) where.ownerUserId = filters.ownerUserId;
  if (filters.companyId) where.id = filters.companyId;
  const term = filters.search;
  if (term) {
    const scoped = getScopedDb(ctx);
    const formerRows = await scoped.companyFormerName.findMany({
      where: { formerName: { contains: escapeLike(term), mode: "insensitive" } },
      select: { companyId: true },
    });
    const [officerRows, addressRows] = await Promise.all([
      scoped.companyOfficer.findMany({ where: { name: { contains: escapeLike(term), mode: "insensitive" } }, select: { companyId: true } }),
      scoped.companyAddress.findMany({
        where: { isCurrent: true, fullAddress: { contains: escapeLike(term), mode: "insensitive" } },
        select: { companyId: true },
      }),
    ]);
    where.OR = [
      { name: { contains: escapeLike(term), mode: "insensitive" } },
      { uen: { contains: escapeLike(term), mode: "insensitive" } },
      { formerName: { contains: escapeLike(term), mode: "insensitive" } },
      { id: { in: [...formerRows, ...officerRows, ...addressRows].map((row) => row.companyId) } },
    ];
  }
  return where;
}
