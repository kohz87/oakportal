// Plain snapshots of what a template can show. Filled from the database by the server layer
// (src/server/templates/load-preview-snapshot.ts). Carries no decrypted ID number, except idNumberFull on the copy a generation run prints from.
export type OfficerSnapshot = {
  id?: string;
  /** The full number, set only on the copy that is printed (see load-print-data.ts). */
  idNumberFull?: string;
  name: string;
  role: string;
  identificationPrefix: string | null;
  identificationLast4: string | null;
  nationality: string | null;
  address: string | null;
  appointmentDate: Date | null;
};

export type ShareholderSnapshot = {
  id?: string;
  identificationType?: string | null;
  identificationPrefix?: string | null;
  identificationLast4?: string | null;
  address?: string | null;
  isCorporate?: boolean;
  /** A company's UEN, printed in full. */
  uen?: string | null;
  name: string;
  shareClass: string;
  shares: number;
  percentage: number | null;
};

export type CompanySnapshot = {
  name: string;
  uen: string;
  entityType: string | null;
  status: string | null;
  incorporationDate: Date | null;
  registeredAddress: string | null;
  homeCurrency: string | null;
  paidUpCapitalCents: number | null;
  issuedCapitalCents: number | null;
  financialYearEndDay: number | null;
  financialYearEndMonth: number | null;
  lastAgmDate: Date | null;
  officers: OfficerSnapshot[];
  shareholders: ShareholderSnapshot[];
};

export type ContactSnapshot = {
  name: string;
  email: string | null;
  phone: string | null;
};

export type TemplateDataInput = {
  company: CompanySnapshot;
  contact: ContactSnapshot | null;
  firmName: string;
  firmAddress?: string | null;
  firmUen?: string | null;
  today: Date;
};
