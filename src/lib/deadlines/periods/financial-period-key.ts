import type { DateOnly } from "@/lib/deadlines/types";

// Oakcloud's stable key for a financial period: FY<period end>.
export function financialPeriodKey(end: DateOnly): string {
  return "FY" + end;
}
