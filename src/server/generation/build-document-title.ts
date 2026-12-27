import { formatDate } from "@/lib/time/format-date";
import { shortCompanyName } from "./short-company-name";

// "Appointment of Corp Sec - Kopi Lane Holdings - 27 Nov 2026". Only people read it; titleWithoutCompany takes the ending off where the company is said already.
export function buildDocumentTitle(templateName: string, companyName: string, date: Date): string {
  return [templateName.trim(), shortCompanyName(companyName), formatDate(date)].join(" - ").slice(0, 300);
}

