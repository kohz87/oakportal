import { calculateFyeFromAccountsDue } from "@/lib/companies/calculate-fye-from-accounts-due";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The calculated financial year end of a record as "31 Dec" (day and month only), or "" when its accounts due date or type gives none.
export function describeAcraFye(record: { accountDueDate: string | null; entityType: string; companyTypeDescription: string | null }): string {
  const fye = calculateFyeFromAccountsDue(record.accountDueDate, record.entityType, record.companyTypeDescription ?? "");
  return fye ? fye.day + " " + MONTHS[fye.month - 1] : "";
}
