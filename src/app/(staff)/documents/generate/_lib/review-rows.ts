import { planBatchItems } from "@/server/generation/plan-batch-items";
import type { RunRow } from "./wizard-types";
import type { WizardCompany, WizardTemplate } from "./wizard-types";

// The drafts the batch will make, shown before anything is generated.
export function reviewRows(templates: readonly WizardTemplate[], companies: readonly WizardCompany[]): RunRow[] {
  return planBatchItems(
    templates.map((template) => ({ id: template.id, name: template.name, version: 1, sharePointRelativeFolderPath: null })),
    companies,
    new Date(),
  ).map((item) => ({
    title: item.title,
    companyId: item.company.id,
    companyName: item.company.name,
    templateName: item.template.name,
    status: "NOT_STARTED",
    message: "",
    missing: [],
  }));
}

