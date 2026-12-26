import type { DocumentAt } from "./document-at";
import { documentAnswers } from "./document-answers";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";
import type { WizardState } from "./wizard-types";

// A batch from the time when its documents shared their answers, with those answers given to each document as its own: every one opens with the values it had, and goes its
// own way from there. A batch that has no shared answers is given back as it is. Answers about people saved by name, before people were picked, stay where the server looks for them.
export function answersApart(state: WizardState): WizardState {
  const { masterValues, companyAnswers, people, personAnswers, sectionTicks } = state;
  const shared = [masterValues, sectionTicks.batch, ...Object.values(companyAnswers), ...Object.values(people), ...Object.values(personAnswers)];
  if (shared.every((one) => Object.keys(one).length === 0)) return state;
  const every: DocumentAt[] = state.companyIds.flatMap((companyId) => state.templateIds.map((templateId) => ({ companyId, templateId })));
  const own = every.reduce((all, at) => {
    const mine = documentAnswers(state, at);
    const given = Object.entries({ ...mine, personAnswers: Object.fromEntries(Object.entries(mine.personAnswers).filter(([tag]) => Object.hasOwn(mine.people, tag))) }).filter(([, answers]) => Object.keys(answers).length > 0);
    return setOwnDocument(all, at, { ...ownAnswers(all, at), ...Object.fromEntries(given) });
  }, state.own);
  const ticks = Object.fromEntries(
    state.companyIds.map((companyId) => [companyId, Object.fromEntries(state.templateIds.map((templateId) => [templateId, { ...sectionTicks.batch[templateId], ...sectionTicks.companies[companyId]?.[templateId] }] as const).filter(([, one]) => Object.keys(one).length > 0))] as const),
  );
  return { ...state, masterValues: {}, companyAnswers: {}, people: {}, personAnswers: Object.fromEntries(Object.entries(personAnswers).map(([id, lists]) => [id, Object.fromEntries(Object.entries(lists).filter(([tag]) => !Object.hasOwn(people[id] ?? {}, tag)))]).filter(([, lists]) => Object.keys(lists!).length > 0)), own, sectionTicks: { batch: {}, companies: Object.fromEntries(Object.entries(ticks).filter(([, one]) => Object.keys(one).length > 0)) } };
}
