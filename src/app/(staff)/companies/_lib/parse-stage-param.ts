import { COMPANY_STAGES } from "@/server/companies/schemas";
import type { CompanyStage } from "./company-types";

// Reads a stage from the URL, which uses lower case ("onboarding"). Unknown values give undefined.
export function parseStageParam(value: string | undefined): CompanyStage | undefined {
  if (!value) return undefined;
  const upper = value.trim().toUpperCase();
  const known = (COMPANY_STAGES as readonly string[]).includes(upper);
  return known ? (upper as CompanyStage) : undefined;
}
