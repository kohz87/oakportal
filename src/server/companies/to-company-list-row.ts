import type { CompanyListFound } from "./company-list-select";

// One company list row: counts, FYE, owner and address looked up for it, capital in cents as plain numbers.
export function toCompanyListRow(row: CompanyListFound, ownerName: string | null, address: string | null) {
  return {
    id: row.id,
    name: row.name,
    uen: row.uen,
    entityType: row.entityType,
    officerCount: row.currentOfficerCount,
    shareholderCount: row.currentShareholderCount,
    stage: row.stage,
    riskRating: row.riskRating,
    financialYearEnd: { day: row.financialYearEndDay, month: row.financialYearEndMonth },
    ownerName,
    status: row.status,
    address,
    currency: row.homeCurrency,
    paidUpCapitalCents: row.paidUpCapitalCents === null ? null : Number(row.paidUpCapitalCents),
    paidUpCapitalCurrency: row.paidUpCapitalCurrency,
    incorporationDate: row.incorporationDate ? row.incorporationDate.toISOString() : null,
    issuedCapitalCents: row.issuedCapitalCents === null ? null : Number(row.issuedCapitalCents),
    issuedCapitalCurrency: row.issuedCapitalCurrency,
  };
}

export type CompanyListRowData = ReturnType<typeof toCompanyListRow>;
