// The stored ACRA columns the records page may sort on, on the server (the table's column keys, so also the ?sort= values). The calculated
// FYE is not stored and does not sort; Level and Officers are text, so they do not sort either. The dates are stored as text: DATE_SORT_KEYS lists them, so blanks and "na" go last.
export const ACRA_SORT_KEYS = [
  "uen",
  "entityName",
  "entityType",
  "companyTypeDescription",
  "entityStatus",
  "registrationIncorporateDate",
  "accountDueDate",
  "annualReturnDate",
  "primarySsicCode",
  "secondarySsicCode",
  "address",
  "postalCode",
  "block",
  "streetName",
  "unitNo",
  "buildingName",
  "formerEntityName1",
  "uenOfAuditFirm1",
  "dataAsOf",
] as const;

export type AcraSortKey = (typeof ACRA_SORT_KEYS)[number];

export const ACRA_DATE_SORT_KEYS: readonly string[] = ["registrationIncorporateDate", "accountDueDate", "annualReturnDate"];
