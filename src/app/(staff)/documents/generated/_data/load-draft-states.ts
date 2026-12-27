import type { Ctx } from "@/lib/ctx/types";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { batchStateOf } from "../../generate/_lib/batch-state-of";
import type { DocumentState } from "../../generate/_lib/document-state";
import { masterFieldKeys } from "../../generate/_lib/master-field-keys";
import { savedView } from "../../generate/_lib/saved-view";
import { setupInput } from "../../generate/_lib/setup-input";
import type { OpenedCompany } from "../../generate/_lib/setup-types";
import { takeReading } from "../../generate/_lib/take-reading";
import { wizardStateFromDraft } from "../../generate/_lib/wizard-draft-state";

/** By company, then template. One the wizard would leave out, because it is gone or cannot be used, is not in it. */
export type DraftStates = Record<string, Record<string, DocumentState>>;

// How each document of a saved batch stands: the very words step 3 has for it, made the same way, from the draft and the records as they are now (batchStateOf). A company that cannot be read says so. Only the
// states leave the server, and nothing is saved.
export async function loadDraftStates(ctx: Ctx, draftId: string, companyIds: readonly string[]): Promise<DraftStates> {
  const [draft, { templates, companies }] = await Promise.all([getWizardDraft(ctx, draftId), listGenerationSources(ctx)]);
  const saved = wizardStateFromDraft(draft.state, templates, companies);
  const chosen = templates.filter(({ id }) => saved.templateIds.includes(id));
  const specs = new Map(mergeFieldSpecs(chosen.map(({ fieldSpecs }) => fieldSpecs)).map((spec) => [spec.key, spec]));
  const keys = splitCompanyQuestions(masterFieldKeys(chosen).flatMap((key) => specs.get(key) ?? [])).shared.map(({ key }) => key);
  const statesOf = async (companyId: string) => {
    const opened = await openSetupDocuments(ctx, setupInput(saved, companyId, keys)).catch((error: unknown) => {
      logUnexpectedError("generation draft states", error);
      return null;
    });
    const read = opened && takeReading(saved, undefined, companyId, opened);
    const company: OpenedCompany | undefined = opened && read ? { ...opened, stamp: "", documents: read.documents, problems: read.problems, defaults: read.defaults } : undefined;
    const state = read?.state ?? saved;
    const viewOf = (at: { companyId: string; templateId: string }) => {
      const one = company?.documents.find(({ templateId }) => templateId === at.templateId);
      return (one && savedView(state.seen, at, one)) ?? { view: "new" as const, what: [] };
    };
    const stateOf = batchStateOf(state, { companies: company ? { [companyId]: company } : {}, viewOf, hasFailed: () => !company }, null);
    return [companyId, Object.fromEntries(state.templateIds.map((templateId) => [templateId, stateOf({ companyId, templateId })]))] as const;
  };
  return Object.fromEntries(await Promise.all(saved.companyIds.filter((id) => companyIds.includes(id)).map(statesOf)));
}
