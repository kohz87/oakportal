import type { WorkflowDocument } from "@/server/generation/workflow/load-draft-workflow";
import type { RunRow } from "./wizard-types";

// A document that is made, as the page that made it lists it, to make its envelope the same way.
export function madeRow({ id, title, companyId, companyName }: WorkflowDocument): RunRow {
  return { itemId: id, documentId: id, title, templateId: id, templateName: title, companyId, companyName, status: "GENERATED", message: "", missing: [] };
}
