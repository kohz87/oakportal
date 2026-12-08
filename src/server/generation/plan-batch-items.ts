import { buildDocumentTitle } from "./build-document-title";

export interface PlanTemplate {
  id: string;
  name: string;
  version: number;
  sharePointRelativeFolderPath: string | null;
}

export interface PlanCompany {
  id: string;
  name: string;
}

export interface PlannedItem {
  displayOrder: number;
  template: PlanTemplate;
  company: PlanCompany;
  title: string;
}

// One item per company and template, companies first, in the order picked.
export function planBatchItems(templates: readonly PlanTemplate[], companies: readonly PlanCompany[], date: Date): PlannedItem[] {
  const items: PlannedItem[] = [];
  for (const company of companies) {
    for (const template of templates) {
      items.push({
        displayOrder: items.length,
        template,
        company,
        title: buildDocumentTitle(template.name, company.name, date),
      });
    }
  }
  return items;
}

