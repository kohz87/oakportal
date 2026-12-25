import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { CompanyListFound } from "./company-list-select";
import { inOfficeWhere } from "./in-office-where";
import { toCompanyListRow } from "./to-company-list-row";

// The owner names, registered-office addresses and number of officers in office today of some companies, looked up together, as a function that makes
// the list row of one. The officers are counted from their dates: a stored count would be wrong from the day somebody starts or leaves.
export async function loadCompanyListLookups(ctx: Ctx, found: readonly CompanyListFound[]) {
  const scoped = getScopedDb(ctx);
  const companyId = { in: found.map((row) => row.id) };
  const [addresses, officers] = await Promise.all([
    scoped.companyAddress.findMany({ where: { companyId, addressType: "REGISTERED_OFFICE", isCurrent: true }, select: { companyId: true, fullAddress: true } }),
    scoped.companyOfficer.groupBy({ by: ["companyId"], where: { companyId, ...inOfficeWhere() }, _count: { _all: true } }),
  ]);
  const owners = await loadUserNames(ctx, found.flatMap((row) => (row.ownerUserId ? [row.ownerUserId] : [])));
  const addressOf = new Map(addresses.map((row) => [row.companyId, row.fullAddress]));
  const countOf = new Map(officers.map((row) => [row.companyId, row._count._all]));
  return (row: CompanyListFound) => toCompanyListRow(row, row.ownerUserId ? (owners.get(row.ownerUserId) ?? null) : null, addressOf.get(row.id) ?? null, countOf.get(row.id) ?? 0);
}
