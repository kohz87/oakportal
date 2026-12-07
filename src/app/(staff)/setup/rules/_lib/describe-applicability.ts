import { isRecord } from "@/lib/db/is-record";

// Who a rule applies to. Applicability is unconditional today, so an empty or ALL definition means every company.
export function describeApplicability(applicability: unknown): string {
  if (!isRecord(applicability) || applicability.kind === undefined || applicability.kind === "ALL") {
    return "All eligible companies";
  }
  return "Companies that meet the conditions";
}
