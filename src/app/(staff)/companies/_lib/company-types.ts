import type { COMPANY_STAGES } from "@/server/companies/schemas";

export type CompanyStage = (typeof COMPANY_STAGES)[number];
export type RiskRating = "LOW" | "MEDIUM" | "HIGH" | "NOT_RATED";

export interface CompanyListFilters {
  q: string;
  stage: CompanyStage | undefined;
  mine: boolean;
}

// Every value is a string so the form can echo what was typed after an error.
export interface CompanyFormDefaults {
  uen: string;
  name: string;
  entityType: string;
  status: string;
  incorporationDate: string;
  primarySsicCode: string;
  primarySsicDescription: string;
  fye: string;
  ownerUserId: string;
  addrPostalCode: string;
  addrStreetName: string;
  addrBlock: string;
  addrLevel: string;
  addrUnit: string;
  addrBuilding: string;
  /** Issued shares and paid-up amount in dollars; shareCapitalId is the line being edited, blank for none. */
  capShares: string;
  capAmount: string;
  shareCapitalId: string;
  /** The year-end choice echoed back after an error (edit only). */
  fyeChange?: string;
  /** The reason typed for clearing the year end, echoed back after an error (edit only). */
  fyeClearReason?: string;
}
