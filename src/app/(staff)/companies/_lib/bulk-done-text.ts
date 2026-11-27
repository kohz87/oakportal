import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";

// The toast line after a bulk change, for example "Archived 3 companies (1 skipped)".
export function bulkDoneText(verb: string, result: BulkCompanyResult): string {
  const noun = result.done === 1 ? "company" : "companies";
  const skipped = result.skipped > 0 ? " (" + result.skipped + " skipped)" : "";
  return verb + " " + result.done + " " + noun + skipped;
}
