import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { TemplateData } from "@/lib/templates/template-data-types";

// Batch-wide typed values fill the keys the company record does not supply. Keys the system derives (company.*,
// contact.*, firm.*, today and the repeat items) are never taken from the batch, so company data always wins.
export function withMasterValues(master: unknown, companyData: TemplateData): TemplateData {
  const typed: TemplateData = {};
  if (master && typeof master === "object" && !Array.isArray(master)) {
    for (const [key, value] of Object.entries(master)) {
      if (typeof value === "string" && !isCompanyDerivedKey(key)) typed[key] = value;
    }
  }
  return { ...typed, ...companyData };
}
