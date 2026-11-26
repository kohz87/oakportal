import type { CompanyFormDefaults } from "./company-types";
import { centsToDollarsInput } from "./cents-to-dollars-input";
import { fyeOptionValue } from "./fye-option-value";
import { toDateInputValue } from "./to-date-input-value";

export interface CompanyDefaultsSource {
  uen: string;
  name: string;
  entityType: string;
  status: string;
  incorporationDate: Date | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  financialYearEndDay: number | null;
  financialYearEndMonth: number | null;
  ownerUserId: string | null;
}

export interface CompanyDefaultsExtras {
  registeredAddress?: {
    postalCode: string | null;
    streetName: string | null;
    block: string | null;
    level: string | null;
    unit: string | null;
    buildingName: string | null;
  } | null;
  paidUpLine?: { id: string; numberOfShares: string | number | bigint; totalValueCents: string | number | bigint } | null;
}

export const BLANK_EXTRA_DEFAULTS = {
  addrPostalCode: "",
  addrStreetName: "",
  addrBlock: "",
  addrLevel: "",
  addrUnit: "",
  addrBuilding: "",
  capShares: "",
  capAmount: "",
  shareCapitalId: "",
};

// Form values for an existing company. A missing year end stays blank ("Not set").
export function companyFormDefaults(company: CompanyDefaultsSource, extras: CompanyDefaultsExtras = {}): CompanyFormDefaults {
  const hasFye = company.financialYearEndDay !== null && company.financialYearEndMonth !== null;
  const address = extras.registeredAddress;
  const line = extras.paidUpLine;
  return {
    uen: company.uen,
    name: company.name,
    entityType: company.entityType,
    status: company.status,
    incorporationDate: toDateInputValue(company.incorporationDate),
    primarySsicCode: company.primarySsicCode ?? "",
    primarySsicDescription: company.primarySsicDescription ?? "",
    fye: hasFye ? fyeOptionValue(company.financialYearEndDay ?? 1, company.financialYearEndMonth ?? 1) : "",
    ownerUserId: company.ownerUserId ?? "",
    addrPostalCode: address?.postalCode ?? "",
    addrStreetName: address?.streetName ?? "",
    addrBlock: address?.block ?? "",
    addrLevel: address?.level ?? "",
    addrUnit: address?.unit ?? "",
    addrBuilding: address?.buildingName ?? "",
    capShares: line ? String(line.numberOfShares) : "",
    capAmount: line ? centsToDollarsInput(line.totalValueCents) : "",
    shareCapitalId: line ? line.id : "",
  };
}
