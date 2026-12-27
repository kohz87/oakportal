import { draftStep } from "@/server/generation/drafts/draft-step";
import { NO_SECTION_TICKS } from "@/lib/templates/sections/batch-section-ticks-schema";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { normaliseFieldValue } from "@/lib/templates/fields/normalise-field-value";
import { answersApart } from "./answers-apart";
import { draftKeeps } from "./draft-keeps";
import { seenInDraft } from "./seen-in-draft";
import { validSectionTicks } from "./valid-section-ticks";
import type { WizardCompany, WizardState, WizardTemplate } from "./wizard-types";
import { INITIAL_WIZARD_STATE } from "./wizard-types";

type SavedState = { step: number; steps?: 2 | 3 } & Pick<WizardState, "templateIds" | "companyIds" | "category" | "query" | "masterValues"> & Partial<Pick<WizardState, "personAnswers" | "companyAnswers" | "sectionTicks" | "people" | "pickedContacts" | "own" | "wording" | "seen" | "versions" | "sendKey" | "peopleBy">>;

// The wizard state to start from when a saved draft is resumed. Templates that no longer exist or are Word templates without their Word file, and companies that no longer exist, are dropped,
// and the step falls back so the person never lands on a step they cannot use. Answers its documents shared go to each of them (answersApart).
export function wizardStateFromDraft(saved: SavedState, templates: readonly WizardTemplate[], companies: readonly WizardCompany[]): WizardState {
  const templateIds = saved.templateIds.filter((id) => templates.some((template) => template.id === id && draftKeeps(template)));
  const companyIds = saved.companyIds.filter((id) => companies.some((company) => company.id === id));
  const versions = Object.fromEntries(Object.entries(saved.versions ?? {}).filter(([id]) => templateIds.includes(id)));
  // The ticks of a template read at an older version than this page has are for that one's sections.
  const known = templates.filter((template) => templateIds.includes(template.id)).map((template) => (versions[template.id] === undefined || versions[template.id] === template.version ? template : { ...template, sections: undefined }));
  const byDocument = <T,>(all: Record<string, Record<string, T>> | undefined): Record<string, Record<string, T>> =>
    Object.fromEntries(Object.entries(all ?? {}).filter(([id]) => companyIds.includes(id)).map(([id, list]) => [id, Object.fromEntries(Object.entries(list).filter(([templateId]) => templateIds.includes(templateId)))]));
  // A value saved as typed text ("15 Mar 2027", "S$1,000") becomes what its control holds.
  const specs = new Map(mergeFieldSpecs(templates.filter((template) => templateIds.includes(template.id)).map((template) => template.fieldSpecs)).map((spec) => [spec.key, spec]));
  return answersApart({
    ...INITIAL_WIZARD_STATE,
    step: templateIds.length === 0 ? 1 : companyIds.length === 0 ? (Math.min(2, draftStep(saved)) as 1 | 2) : draftStep(saved),
    templateIds,
    companyIds,
    category: saved.category,
    query: saved.query,
    masterValues: Object.fromEntries(
      Object.entries(saved.masterValues).map(([key, value]) => {
        const spec = specs.get(key);
        return [key, spec ? normaliseFieldValue(spec, value) : value];
      }),
    ),
    people: Object.fromEntries(Object.entries(saved.people ?? {}).filter(([companyId]) => companyIds.includes(companyId))),
    companyAnswers: Object.fromEntries(Object.entries(saved.companyAnswers ?? {}).filter(([companyId]) => companyIds.includes(companyId))),
    sectionTicks: validSectionTicks(saved.sectionTicks ?? NO_SECTION_TICKS, known, companyIds),
    pickedContacts: saved.pickedContacts ?? {},
    own: byDocument(saved.own),
    wording: byDocument(saved.wording),
    seen: byDocument(seenInDraft(saved)),
    versions,
    peopleBy: saved.peopleBy,
    ...(saved.sendKey === undefined ? {} : { sendKey: saved.sendKey }),
    personAnswers: Object.fromEntries(Object.entries(saved.personAnswers ?? {}).filter(([companyId]) => companyIds.includes(companyId))),
  });
}
