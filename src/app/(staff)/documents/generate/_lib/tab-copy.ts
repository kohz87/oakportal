import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { sessionCompanyAnswers } from "./session-company-answers";
import { wizardSessionValues } from "./wizard-session-values";
import type { WizardState } from "./wizard-types";

// What the browser tab keeps of a batch: no ID numbers, no answers about people, nothing typed for one company, and no document with a number shaped like an
// ID in its text. whole: false when something had to be left out, which a refresh of the page would lose.
export function tabCopy(state: WizardState): { state: WizardState; whole: boolean } {
  const byDocument = <T,>(all: Record<string, Record<string, T>>, keep: (one: T) => T | null) =>
    Object.fromEntries(Object.entries(all).map(([id, list]) => [id, Object.fromEntries(Object.entries(list).flatMap(([templateId, one]) => (keep(one) === null ? [] : [[templateId, keep(one)!]])))]));
  const kept: WizardState = {
    ...state,
    masterValues: wizardSessionValues(state.masterValues),
    personAnswers: {},
    companyAnswers: sessionCompanyAnswers(state.companyAnswers),
    own: byDocument(state.own, (own) => ({ ...own, ...(own.masterValues ? { masterValues: wizardSessionValues(own.masterValues) } : {}), ...(own.companyAnswers ? { companyAnswers: sessionCompanyAnswers({ own: own.companyAnswers }).own ?? {} } : {}) })),
    wording: byDocument(state.wording, (live) => {
      const text = JSON.stringify(live);
      return maskIdText(text) === text ? live : null;
    }),
  };
  if (kept.signing && maskIdText(kept.signing.message) !== kept.signing.message) delete kept.signing;
  const counted = ({ masterValues, companyAnswers, personAnswers, own, wording, signing }: WizardState) => JSON.stringify([signing, masterValues, companyAnswers, own, Object.values(wording).map((list) => Object.keys(list)), Object.keys(personAnswers).filter((id) => Object.values(personAnswers[id]!).some((people) => Object.values(people).some((one) => Object.keys(one).length > 0)))]);
  return { state: kept, whole: counted(kept) === counted(state) };
}
