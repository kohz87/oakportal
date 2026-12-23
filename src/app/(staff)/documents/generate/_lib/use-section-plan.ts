"use client";

import type { CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { batchAsks } from "./batch-asks";
import { companyAnswerState } from "./company-answer-state";
import { configureDetailsInput } from "./configure-details-input";
import { joinAnswers } from "./join-answers";
import { masterPayload } from "./master-payload";
import { missingDetails } from "./missing-details";
import { printedRecordKeys } from "./printed-record-keys";
import { recordChanges } from "./record-changes";
import { ruleValuesInput } from "./rule-values-input";
import { sendableRecordKeys } from "./sendable-record-keys";
import { sectionPlan } from "./section-plan";
import { useConfigureDetails } from "./use-configure-details";
import { useRuleValues } from "./use-rule-values";
import { validSectionTicks } from "./valid-section-ticks";
import type { WizardCompany, WizardState, WizardTemplate } from "./wizard-types";

// Which sections each document of the batch will have, what is therefore asked, the answers as they are sent, and
// what the companies' records hold and lack. Everything the person
// typed stays in state (again: a higher number reads the records once more): an answer whose section is off is neither checked nor sent, and is there again when the section comes back.
export function useSectionPlan(input: {
  state: WizardState;
  templates: readonly WizardTemplate[];
  companies: readonly WizardCompany[];
  specs: readonly FieldSpec[];
  questions: readonly CompanyQuestion[];
  company: { sources: readonly CompanySource[]; loading: boolean };
  again: number;
}) {
  const { state, templates, companies, specs, questions, company, again } = input;
  const companyIds = companies.map(({ id }) => id);
  const ticks = validSectionTicks(state.sectionTicks, templates, companyIds);
  const answersFor = (asksOf: Parameters<typeof companyAnswerState>[1]) => companyAnswerState(state.companyAnswers, asksOf, company.sources, state.pickedContacts);
  const shared = formatFieldValues(masterPayload(specs.map(({ key }) => key), state.masterValues), specs).values;
  // An answer that is wrong decides nothing until it is put right.
  const all = answersFor(() => ({ questions: [...questions], printed: new Set() }));
  const sound = Object.fromEntries(
    Object.entries(all.payload).map(([companyId, own]) => [
      companyId,
      Object.fromEntries(Object.entries(own).filter(([key]) => !all.problems.some((problem) => problem.companyId === companyId && problem.question === key))),
    ]),
  );
  const wanted = ruleValuesInput({ templates, companyIds, specs, questions, shared, answers: joinAnswers(sound, recordChanges(state.companyAnswers, companies, () => new Set(templates.flatMap(printedRecordKeys))).payload) });
  const rules = useRuleValues(wanted, questions.length > 0 && company.loading, again);
  const plan = sectionPlan({ templates, companyIds, ticks, shared, loaded: rules.values.values, hidden: rules.values.hidden });
  const asks = batchAsks(plan, specs, questions, companies);
  const own = answersFor(asks.ofCompany);
  const details = useConfigureDetails(state.step < 3 ? null : configureDetailsInput({ plan, specs, shared, answers: own.payload }), rules.loading || (questions.length > 0 && company.loading), again);
  const read = !details.loading && !details.error;
  const record = recordChanges(state.companyAnswers, companies, (companyId) => sendableRecordKeys(plan, companyId, read && Object.hasOwn(details.values, companyId) ? details.values[companyId]!.record : undefined));
  const answers = { ...own, payload: joinAnswers(own.payload, record.payload), problems: [...own.problems, ...record.problems] };
  return { ticks, plan, asks, answers, loading: rules.loading, error: rules.error, details: { of: details.values, missing: missingDetails(details.values, companies, asks.ofCompany, record.payload), changes: record.payload, loading: details.loading, error: details.error } };
}
