// What "Only if" can check for the "A company is created" trigger, with the stored values and their words. Pure data and no server
// imports, so the builder can use it too. Only these three facts are loaded for a company (see load-company-facts.ts).
import type { CompanyStatus, EntityType, RiskRating } from "@/generated/prisma/client";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { riskLabel } from "@/lib/labels/risk-label";

const ENTITY_TYPES = [
  "PRIVATE_LIMITED",
  "EXEMPTED_PRIVATE_LIMITED",
  "PUBLIC_LIMITED",
  "PUBLIC_COMPANY_LIMITED_BY_GUARANTEE",
  "SOLE_PROPRIETORSHIP",
  "PARTNERSHIP",
  "LIMITED_PARTNERSHIP",
  "LIMITED_LIABILITY_PARTNERSHIP",
  "FOREIGN_COMPANY",
  "VARIABLE_CAPITAL_COMPANY",
  "OTHER",
] as const satisfies readonly EntityType[];

const STATUSES = [
  "LIVE",
  "STRUCK_OFF",
  "WINDING_UP",
  "DISSOLVED",
  "IN_LIQUIDATION",
  "IN_RECEIVERSHIP",
  "AMALGAMATED",
  "CONVERTED",
  "OTHER",
] as const satisfies readonly CompanyStatus[];

const RISKS = ["LOW", "MEDIUM", "HIGH", "NOT_RATED"] as const satisfies readonly RiskRating[];

export const COMPANY_CONDITION_FIELDS: readonly { key: string; label: string; options: readonly { value: string; label: string }[] }[] = [
  { key: "company.entityType", label: "Company type", options: ENTITY_TYPES.map((value) => ({ value, label: humanizeEnum(value) })) },
  { key: "company.status", label: "Company status", options: STATUSES.map((value) => ({ value, label: humanizeEnum(value) })) },
  { key: "company.riskRating", label: "Risk rating", options: RISKS.map((value) => ({ value, label: riskLabel(value) })) },
];
