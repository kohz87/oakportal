import type { CompanyEditDefaults } from "./company-types";
import { fyeOptionValue } from "./fye-option-value";
import { toDateInputValue } from "./to-date-input-value";

// The stored company fields the edit form starts from.
export interface CompanyEditSource {
  uen: string;
  name: string;
  entityType: string;
  status: string;
  incorporationDate: Date | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  secondarySsicCode: string | null;
  secondarySsicDescription: string | null;
  financialYearEndDay: number | null;
  financialYearEndMonth: number | null;
}

export interface CompanyEditExtras {
  registeredAddress?: {
    postalCode: string | null;
    streetName: string | null;
    block: string | null;
    level: string | null;
    unit: string | null;
    buildingName: string | null;
    country?: string | null;
  } | null;
  /** The year of the first financial year end, or null when it is not known. */
  firstFyeYear: number | null;
}

// Form values for an existing company on the edit page. Blanks are "", never null. Stored upper-case countries read in
// title case ("SINGAPORE" shows "Singapore").
export function companyEditDefaults(company: CompanyEditSource, extras: CompanyEditExtras): CompanyEditDefaults {
  const hasFye = company.financialYearEndDay !== null && company.financialYearEndMonth !== null;
  const address = extras.registeredAddress;
  const firstFyeYear = extras.firstFyeYear === null ? "" : String(extras.firstFyeYear);
  const country = address?.country ? address.country.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase()) : "Singapore";
  return {
    uen: company.uen,
    name: company.name,
    entityType: company.entityType,
    status: company.status,
    incorporationDate: toDateInputValue(company.incorporationDate),
    primarySsicCode: company.primarySsicCode ?? "",
    primarySsicDescription: company.primarySsicDescription ?? "",
    secondarySsicCode: company.secondarySsicCode ?? "",
    secondarySsicDescription: company.secondarySsicDescription ?? "",
    fye: hasFye ? fyeOptionValue(company.financialYearEndDay ?? 1, company.financialYearEndMonth ?? 1) : "",
    firstFyeYear,
    firstFyeYearOriginal: firstFyeYear,
    addrBlock: address?.block ?? "",
    addrStreetName: address?.streetName ?? "",
    addrBuilding: address?.buildingName ?? "",
    addrLevel: address?.level ?? "",
    addrUnit: address?.unit ?? "",
    addrCountry: country,
    addrPostalCode: address?.postalCode ?? "",
  };
}
