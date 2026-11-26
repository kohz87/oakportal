// Choices the catalog forms offer. The service schemas (src/server/catalog/schemas.ts) enforce the same values.
export const SERVICE_CADENCE_VALUES = ["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME", "AD_HOC", "CUSTOM"] as const;

export const MONITORING_PROFILE_VALUES = ["CORPORATE_TAX", "CORPORATE_SECRETARIAL", "NOMINEE_DIRECTOR"] as const;
