import type { Ctx } from "@/lib/ctx/types";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { batchDraftPayload } from "../../../src/app/(staff)/documents/generate/_lib/batch-draft-payload";
import { keepChange } from "../../../src/app/(staff)/documents/generate/_lib/keep-change";
import { keptWording } from "../../../src/app/(staff)/documents/generate/_lib/kept-wording";
import { putAdded } from "../../../src/app/(staff)/documents/generate/_lib/put-added";
import { setupInput } from "../../../src/app/(staff)/documents/generate/_lib/setup-input";
import type { OpenedCompany } from "../../../src/app/(staff)/documents/generate/_lib/setup-types";
import { takeReading } from "../../../src/app/(staff)/documents/generate/_lib/take-reading";
import { INITIAL_WIZARD_STATE, type WizardState } from "../../../src/app/(staff)/documents/generate/_lib/wizard-types";

// "Fill in and edit" with one document, without a browser: the steps of useSetupDocuments one by one, on the same functions.
export function makeSetupPage(ctx: Ctx, companyId: string, templateId: string, start: Partial<WizardState> = {}) {
  const at = { companyId, templateId };
  let state: WizardState = { ...INITIAL_WIZARD_STATE, step: 3, templateIds: [templateId], companyIds: [companyId], ...start };
  let company: OpenedCompany | undefined;
  const all = (): Record<string, OpenedCompany> => (company ? { [companyId]: company } : {});
  const keys = () => [...new Set([...Object.keys(state.masterValues), ...(company ? splitCompanyQuestions(company.specs).shared.map((spec) => spec.key) : [])])].sort();
  const page = {
    at,
    ctx,
    get state() { return state; },
    set state(next: WizardState) { state = next; },
    get company() { return company!; },
    get one() { return company!.documents[0]!; },
    get live() { return company!.documents[0]!.live; },
    async read() {
      const opened = await openSetupDocuments(page.ctx, setupInput(state, companyId, keys()));
      const taken = takeReading(state, company, companyId, opened);
      state = taken.state;
      company = { ...opened, stamp: "", problems: taken.problems, defaults: taken.defaults, documents: taken.documents };
    },
    edit(live: LiveDocument) {
      const before = page.live.state;
      company = { ...page.company, documents: [{ ...page.one, live }] };
      const { shared, questions } = splitCompanyQuestions(page.company.specs);
      state = keepChange(state, at, before, live.state, { shared, questions, lists: page.company.lists, picks: [], defaults: page.company.defaults, agreementId: page.one.agreementId });
    },
    async add(added: AddedSection[], order: string[]) {
      state = putAdded(state, at, added, order, baseSectionIds(page.live.state));
      await page.read();
    },
    keep: () => void (state = keptWording(state, all())),
    // The draft saves itself, as the server takes it, and is opened by another window or on another day.
    async reload() {
      page.keep();
      const { id } = await saveWizardDraft(page.ctx, { state: batchDraftPayload(state) });
      state = { ...INITIAL_WIZARD_STATE, ...(await getWizardDraft(page.ctx, id)).state } as WizardState;
      company = undefined;
      await page.read();
    },
    async generate() {
      page.keep();
      await page.read();
      const { templateIds, companyIds, masterValues, companyAnswers, personAnswers, people, own, sectionTicks, versions } = state;
      const { batchId, items } = await startGenerationBatch(page.ctx, { templateIds, companyIds, masterValues, companyAnswers, personAnswers, people, own, sections: sectionTicks, templateVersions: versions, fillDefaults: true });
      const result = await generateBatchItem(page.ctx, { batchId, itemId: items[0]!.itemId, shown: JSON.stringify(page.live) });
      return { result, documentId: items[0]!.documentId };
    },
  };
  return page;
}
