import type { DocumentAt } from "./document-at";
import { documentState, type DocumentState } from "./document-state";
import type { SetupDocuments } from "./use-setup-documents";
import { wasOpened } from "./was-opened";
import type { WizardState } from "./wizard-types";

// How any document of the batch stands (documentState), for everything on the page that says so: the tabs, the overview, the list of companies, the checks and the bar. shown: the one on the screen, if any.
export function batchStateOf(state: WizardState, documents: Pick<SetupDocuments, "companies" | "viewOf" | "hasFailed">, shown: DocumentAt | null): (at: DocumentAt) => DocumentState {
  return (at) => {
    const { view } = documents.viewOf(at);
    return documentState({
      state,
      company: documents.companies[at.companyId],
      at,
      view: view === "new" && wasOpened(state, at, view) ? "seen" : view,
      isShown: at.companyId === shown?.companyId && at.templateId === shown.templateId,
      hasFailed: documents.hasFailed(at.companyId),
    });
  };
}
