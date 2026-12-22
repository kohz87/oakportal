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

// Record details beyond the profile basics. directorsFees: one total per financial year, by year end ("2025-12-31"); latestYearEnd is the
// company's last year end that has passed.
export type CompanyDetailSnapshot = {
  gstNumber: string | null;
  gstRegistrationDate: Date | null;
  primaryActivity: string | null;
  secondaryActivity: string | null;
  auditorName: string | null;
  auditorAddress: string | null;
  /** The registered address in parts and as a letter prints it, by part ("block", "letter"). */
  address?: Record<string, string>;
  /** The first financial year end ("2026-12-31"). */
  firstYearEnd?: string | null;
  shareClasses: { shareClass: string; shares: bigint; cents: number; currency: string }[];
  directorsFees: { yearEnd: string; cents: number; currency: string }[];
  latestYearEnd: string | null;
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
  /** Absent when the caller has no use for them; the fields are then missing. */
  details?: CompanyDetailSnapshot;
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
  /** The financial year the document is about ("2025-12-31"): undefined means the company's latest, null that it is not known. */
  documentYearEnd?: string | null;
};
