import { formatDate } from "@/lib/time/format-date";
import { shortCompanyName } from "./short-company-name";

// "DR_Appointment of Corp Sec_Kopi Lane Holdings_27 Nov 2026", the title pattern the mockup uses.
export function buildDocumentTitle(templateName: string, companyName: string, date: Date): string {
  return [templateName.trim(), shortCompanyName(companyName), formatDate(date)].join("_").slice(0, 300);
}

