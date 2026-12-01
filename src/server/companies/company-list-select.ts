import type { Prisma } from "@/generated/prisma/client";

// The company fields a list row needs.
export const COMPANY_LIST_SELECT = {
  id: true,
  name: true,
  uen: true,
  entityType: true,
  currentOfficerCount: true,
  currentShareholderCount: true,
  stage: true,
  riskRating: true,
  status: true,
  ownerUserId: true,
  financialYearEndDay: true,
  financialYearEndMonth: true,
  homeCurrency: true,
  paidUpCapitalCents: true,
  paidUpCapitalCurrency: true,
  incorporationDate: true,
  issuedCapitalCents: true,
  issuedCapitalCurrency: true,
} as const satisfies Prisma.CompanySelect;

export type CompanyListFound = Prisma.CompanyGetPayload<{ select: typeof COMPANY_LIST_SELECT }>;
