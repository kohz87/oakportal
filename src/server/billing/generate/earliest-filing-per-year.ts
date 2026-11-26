import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { POSTPAID_TRIGGER_OBLIGATIONS, type PostpaidTrigger } from "../billing-constants";
import type { CompletedFiling } from "./load-filings-by-rule";

export type ServiceFacts = { companyId: string; startDate: Date; engagementStartYearOfAssessment: number | null };

// The day each year of assessment was first filed for this company, counted only from the service's engagement start.
export function earliestFilingPerYear(filings: readonly CompletedFiling[], trigger: PostpaidTrigger, service: ServiceFacts): Map<number, string> {
  const codes: readonly string[] = POSTPAID_TRIGGER_OBLIGATIONS[trigger];
  const serviceStart = storedDayKey(service.startDate);
  const earliest = new Map<number, string>();
  for (const filing of filings) {
    if (filing.companyId !== service.companyId || !codes.includes(filing.ruleCode)) continue;
    const filedOn = singaporeDayKey(filing.completedAt);
    if (service.engagementStartYearOfAssessment != null) {
      if (filing.yearOfAssessment < service.engagementStartYearOfAssessment) continue;
    } else if (filedOn < serviceStart) {
      continue;
    }
    const known = earliest.get(filing.yearOfAssessment);
    if (!known || filedOn < known) earliest.set(filing.yearOfAssessment, filedOn);
  }
  return earliest;
}
