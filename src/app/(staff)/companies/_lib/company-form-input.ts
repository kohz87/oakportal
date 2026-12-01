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
