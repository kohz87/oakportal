"use client";

import { useEffect } from "react";
import type { CompanyAnswer, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { Party } from "@/lib/templates/party/party-types";
import { useCompanySources } from "./use-company-sources";
import { withDefaultAnswers } from "./with-default-answers";
import type { WizardState } from "./wizard-types";

// The "For each company" card's state: what each chosen company offers for the person and fee questions, and how an answer is kept. A question nobody
// has touched gets its default (the only person who fits, the named service's single fee) when the lists arrive. again: a higher number reads the lists once more.
export function useCompanyAnswers(state: WizardState, update: (patch: Partial<WizardState>) => void, questions: readonly CompanyQuestion[], templateVersions: Readonly<Record<string, number>>, onFilled?: (patch: Partial<WizardState>) => void, again = 0) {
  const { sources, loading, error } = useCompanySources(questions.length > 0, state.templateIds, state.companyIds, templateVersions, again);

  useEffect(() => {
    const companyAnswers = withDefaultAnswers(state.companyAnswers, questions, sources);
    if (companyAnswers === state.companyAnswers) return;
    update({ companyAnswers });
    onFilled?.({ companyAnswers });
    // Runs when new lists arrive or the answers are replaced; the questions change only with the lists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources, state.companyAnswers]);

  // found: the contact picked with Someone else, kept so the name can be shown again.
  const answer = (companyId: string, key: string, value: CompanyAnswer, found?: Party) =>
    update({
      companyAnswers: { ...state.companyAnswers, [companyId]: { ...state.companyAnswers[companyId], [key]: value } },
      ...(found ? { pickedContacts: { ...state.pickedContacts, [found.key]: found } } : {}),
    });

  return { sources, loading, error, answer };
}
