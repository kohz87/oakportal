import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { agreementSortValue } from "./agreement-sort-value";
import { buildAgreementListWhere, type AgreementListInput } from "./build-agreement-list-where";
import { buildAgreementRows } from "./build-agreement-rows";
import type { AgreementListRow } from "./agreement-list-row";

export const AGREEMENTS_PAGE_SIZE = 50;
// A column sort reads every matching agreement's row (the sorted columns are worked out, not stored), up to this many.
export const AGREEMENTS_SORT_LIMIT = 5000;

// One page (page from 1, 50 rows) of the service agreements for Money > Agreements, newest first, or in a column's order across every page
// (sort). The search matches the company's name or the letter's title; companyId narrows to the agreements where that company is the primary
// one or covered; status and renewing (effective, renewing within 60 days) narrow in the query too, and an agreement of a deleted company
// is never counted or listed. countAgreements gives the total for the pager.
export async function listAgreements(ctx: Ctx, input: AgreementListInput & { page?: number; pageSize?: number; sort?: SortState } = {}): Promise<AgreementListRow[]> {
  await requirePermission(ctx, "billing", "read");
  const where = await buildAgreementListWhere(ctx, input);
  const scoped = getScopedDb(ctx);
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? AGREEMENTS_PAGE_SIZE;
  if (input.sort) {
    const all = await buildAgreementRows(ctx, await scoped.serviceAgreement.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: AGREEMENTS_SORT_LIMIT }));
    return paginateRows(sortRows(all, input.sort, agreementSortValue), page, pageSize);
  }
  const found = await scoped.serviceAgreement.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (page - 1) * pageSize, take: pageSize });
  return buildAgreementRows(ctx, found);
}
