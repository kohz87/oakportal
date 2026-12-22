"use client";

import type { CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { batchAsks } from "./batch-asks";
import { companyAnswerState } from "./company-answer-state";
import { configureDetailsInput } from "./configure-details-input";
import { masterPayload } from "./master-payload";
import { missingDetails } from "./missing-details";
import { ruleValuesInput } from "./rule-values-input";
import { sectionPlan } from "./section-plan";
import { useConfigureDetails } from "./use-configure-details";
import { useRuleValues } from "./use-rule-values";
import { validSectionTicks } from "./valid-section-ticks";
import type { WizardCompany, WizardState, WizardTemplate } from "./wizard-types";

// Which sections each document of the batch will have, what is therefore asked, the answers as they are sent, and
// what the companies' records lack. Everything the person
// typed stays in state: an answer whose section is off is neither checked nor sent, and is there again when the section comes back.
export function useSectionPlan(input: {
  state: WizardState;
  templates: readonly WizardTemplate[];
  companies: readonly WizardCompany[];
  specs: readonly FieldSpec[];
  questions: readonly CompanyQuestion[];
  company: { sources: readonly CompanySource[]; loading: boolean };
}) {
  const { state, templates, companies, specs, questions, company } = input;
  const companyIds = companies.map(({ id }) => id);
  const ticks = validSectionTicks(state.sectionTicks, templates, companyIds);
  const answersFor = (asksOf: Parameters<typeof companyAnswerState>[1]) => companyAnswerState(state.companyAnswers, asksOf, company.sources, state.pickedContacts);
  const shared = formatFieldValues(masterPayload(specs.map(({ key }) => key), state.masterValues, specs), specs).values;
  // An answer that is wrong decides nothing until it is put right.
  const all = answersFor(() => ({ questions: [...questions], printed: new Set() }));
  const sound = Object.fromEntries(
    Object.entries(all.payload).map(([companyId, own]) => [
      companyId,
      Object.fromEntries(Object.entries(own).filter(([key]) => !all.problems.some((problem) => problem.companyId === companyId && problem.question === key))),
    ]),
  );
  const wanted = ruleValuesInput({ templates, companyIds, specs, questions, shared, answers: sound });
  const rules = useRuleValues(wanted, questions.length > 0 && company.loading);
  const plan = sectionPlan({ templates, companyIds, ticks, shared, loaded: rules.values });
  const asks = batchAsks(plan, specs, questions, companies);
  const answers = answersFor(asks.ofCompany);
  const details = useConfigureDetails(state.step < 3 ? null : configureDetailsInput({ plan, specs, questions, shared, answers: answers.payload }), rules.loading || (questions.length > 0 && company.loading));
  return { ticks, plan, asks, answers, loading: rules.loading, error: rules.error, details: { of: details.values, missing: missingDetails(details.values, companies, asks.ofCompany), error: details.error } };
}
