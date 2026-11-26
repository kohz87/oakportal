import type { MonitoringProfile, ServiceCadence } from "../../../src/generated/prisma/client";

export type CatalogVariantSeed = {
  code: string;
  name: string;
  cadence: ServiceCadence;
  version: number;
  monitoring: MonitoringProfile[];
  ruleCodes: string[];
};

export type CatalogFamilySeed = {
  code: string;
  name: string;
  displayOrder: number;
  variants: CatalogVariantSeed[];
};

// From the mockup's service catalog. Fees and scope text are not modelled yet (Phase 4), so they are not seeded.
export const CATALOG_FAMILY_SEEDS: CatalogFamilySeed[] = [
  {
    code: "CORPORATE_SECRETARIAL",
    name: "Corporate Secretarial",
    displayOrder: 0,
    variants: [
      {
        code: "CORPORATE_SECRETARIAL_SERVICES",
        name: "Corporate Secretarial Services",
        cadence: "ANNUALLY",
        version: 4,
        monitoring: ["CORPORATE_SECRETARIAL"],
        ruleCodes: ["SG_AGM_DUE", "SG_ANNUAL_RETURN"],
      },
    ],
  },
  {
    code: "CORPORATE_TAX",
    name: "Corporate Tax",
    displayOrder: 1,
    variants: [
      {
        code: "CORPORATE_TAX",
        name: "Corporate Tax",
        cadence: "ANNUALLY",
        version: 2,
        monitoring: ["CORPORATE_TAX"],
        ruleCodes: ["SG_ECI", "SG_FORM_C"],
      },
    ],
  },
  {
    code: "PAYROLL",
    name: "Payroll",
    displayOrder: 2,
    variants: [
      {
        code: "PAYROLL_MONTHLY",
        name: "Payroll, monthly",
        cadence: "MONTHLY",
        version: 1,
        monitoring: [],
        ruleCodes: [],
      },
    ],
  },
];
