// Choices for select inputs. The values must match the Prisma enums and the zod schemas in src/server/companies.
export const OFFICER_ROLE_VALUES = [
  "DIRECTOR", "MANAGING_DIRECTOR", "ALTERNATE_DIRECTOR", "NOMINEE_DIRECTOR", "SECRETARY", "CEO", "CFO",
  "AUDITOR", "LIQUIDATOR", "RECEIVER", "JUDICIAL_MANAGER",
] as const;
export const ID_TYPE_VALUES = ["NRIC", "FIN", "PASSPORT", "UEN", "OTHER"] as const;
export const CONTACT_TYPE_VALUES = ["INDIVIDUAL", "CORPORATE"] as const;
export const RISK_VALUES = ["LOW", "MEDIUM", "HIGH", "NOT_RATED"] as const;
