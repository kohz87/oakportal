export interface CompanyFormAddressInput {
  postalCode: string;
  streetName: string;
  block: string | null;
  level: string | null;
  unit: string | null;
  buildingName: string | null;
}

export interface CompanyFormCapitalInput {
  shareCapitalId: string | null;
  numberOfShares: string;
  totalValueCents: string;
  currency: "SGD";
}

export interface CompanyFormInput {
  name: string;
  uen: string;
  entityType: string;
  status: string;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  incorporationDate: string | null;
  /** Left out (not null) when the form did not send a year end at all, so the stored one is kept. */
  financialYearEndDay?: number | null;
  financialYearEndMonth?: number | null;
  ownerUserId: string | null;
  /** Registered address; null when every address field is blank. */
  registeredAddress: CompanyFormAddressInput | null;
  /** Paid-up capital in cents; null when both capital fields are blank. */
  paidUpCapital: CompanyFormCapitalInput | null;
}

// What the edit page sends to the update service. It has no owner and no paid-up capital key at all (not null), so a save
// leaves both as they are.
export interface CompanyEditInput {
  name: string;
  entityType: string;
  status: string;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  secondarySsicCode: string | null;
  secondarySsicDescription: string | null;
  incorporationDate: string | null;
  financialYearEndDay?: number | null;
  financialYearEndMonth?: number | null;
  registeredAddress: CompanyFormAddressInput | null;
  /** Only when the person typed a different first year; a string when it is not four digits (the schema refuses it). */
  firstFinancialYear?: number | string;
}
