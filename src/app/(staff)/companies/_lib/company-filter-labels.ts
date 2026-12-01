import { stageLabel } from "@/lib/labels/stage-label";
import type { CompanyListFilters } from "./company-types";

// The stage and owner filters that are on, in plain words, for the empty list to name ("Stage: Onboarding", "My companies").
export function companyFilterLabels(filters: CompanyListFilters): string[] {
  return [...(filters.stage ? ["Stage: " + stageLabel(filters.stage)] : []), ...(filters.mine ? ["My companies"] : [])];
}
