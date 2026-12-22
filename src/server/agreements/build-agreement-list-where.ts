import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { agreementStatusWhere, type AgreementStatusFilter } from "./agreement-status-where";
import { findRenewingAgreementIds } from "./find-renewing-agreement-ids";

export type AgreementListInput = { q?: string; companyId?: string; status?: AgreementStatusFilter; renewing?: boolean };

// The agreements the Agreements list matches: the search (company name or letter title), the company picked in the header, the status and
// renewing-soon choices, and never an agreement of a deleted company. The caller has checked billing:read. The list and its count read the same
// condition, so the pager's total is the number of rows the pages hold. The database joins to the company and the letter, so no match is left
// out however many documents or companies the search fits.
export async function buildAgreementListWhere(ctx: Ctx, input: AgreementListInput): Promise<Prisma.ServiceAgreementWhereInput> {
  const text = input.q?.trim().slice(0, 200);
  const needle = text ? { contains: escapeLike(text), mode: "insensitive" as const } : null;
  const searchWhere = needle ? { OR: [{ primaryCompany: { name: needle } }, { generatedDocument: { title: needle } }] } : {};
  const companyWhere = input.companyId ? { OR: [{ primaryCompanyId: input.companyId }, { entities: { some: { companyId: input.companyId } } }] } : {};
  const liveWhere = { primaryCompany: { deletedAt: null } };
  const statusWhere = input.status ? agreementStatusWhere(input.status) : {};
  const renewingWhere = input.renewing
    ? { id: { in: await findRenewingAgreementIds(ctx, { AND: [searchWhere, companyWhere, liveWhere] }, singaporeDayKey(new Date())) } }
    : {};
  return { AND: [searchWhere, companyWhere, liveWhere, statusWhere, renewingWhere] };
}
