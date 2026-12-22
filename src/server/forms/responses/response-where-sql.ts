import { Prisma } from "@/generated/prisma/client";
import { dateRangeBounds } from "./date-range-bounds";
import type { ResponseFilter } from "./response-filter";
import { searchFilterSql } from "./search-filter-sql";
import { statusFilterSql } from "./status-filter-sql";
import { tagFilterSql } from "./tag-filter-sql";

// The FROM and WHERE of a response list, export or bulk action, as one SQL piece: this workspace, this form, live responses only, then the
// filter pieces. The alias is s. Ids, when given, narrow it to those responses.
export function responseWhereSql(input: {
  workspaceId: string;
  formId: string;
  filter: ResponseFilter;
  companyKey: string | null;
  /** True when the person may view companies, so the search box may match a linked company's name. */
  searchCompanyNames: boolean;
  /** True when the person may view contacts, so the search box may match a linked contact's name or email. */
  searchContacts: boolean;
  ids?: readonly string[];
}): Prisma.Sql {
  const clauses: Prisma.Sql[] = [
    Prisma.sql`s."workspaceId" = ${input.workspaceId}`,
    Prisma.sql`s."formId" = ${input.formId}`,
    Prisma.sql`s."deletedAt" IS NULL`,
  ];
  const status = statusFilterSql(input.filter.status);
  if (status) clauses.push(status);
  const search = searchFilterSql(input.filter.q, input.companyKey, input.searchCompanyNames, input.searchContacts);
  if (search) clauses.push(search);
  clauses.push(...tagFilterSql(input.filter.tags, input.filter.notTags));
  const bounds = dateRangeBounds(input.filter.from, input.filter.to);
  if (bounds.gte) clauses.push(Prisma.sql`s."submittedAt" >= ${bounds.gte}`);
  if (bounds.lt) clauses.push(Prisma.sql`s."submittedAt" < ${bounds.lt}`);
  if (input.ids) clauses.push(Prisma.sql`s."id" = ANY(${[...input.ids]}::text[])`);
  const joined = clauses.reduce((acc, clause) => Prisma.sql`${acc} AND ${clause}`);
  return Prisma.sql`FROM "FormSubmission" s WHERE ${joined}`;
}
