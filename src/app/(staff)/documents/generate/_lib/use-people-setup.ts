"use client";

import { useEffect, useMemo, useRef } from "react";
import { defaultPicks } from "@/lib/templates/party/default-picks";
import { legacyAnswersToPicks } from "@/lib/templates/party/legacy-answers-to-picks";
import type { Party, PartyPicks } from "@/lib/templates/party/party-types";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { listsInUse } from "./lists-in-use";
import { personAnswerProblems } from "./person-answer-problems";
import { peoplePayload } from "./people-payload";
import { pickProblems } from "./pick-problems";
import { refreshedPicks } from "./refreshed-picks";
import { setPersonAnswer } from "./set-person-answer";
import { togglePick } from "./toggle-pick";
import { usePersonQuestions } from "./use-person-questions";
import type { WizardState } from "./wizard-types";

// The People card's state: the lists the chosen templates ask about, the picks, and the answers per picked person. When the lists load,
// one with no picks yet gets its defaults, and answers saved by name (before people had keys) move to their keys. again: a higher number reads the lists once more, and one nobody changed follows the record.
export function usePeopleSetup(state: WizardState, update: (patch: Partial<WizardState>) => void, templateIds: readonly string[], plan: Parameters<typeof listsInUse>[1], onFilled?: (patch: Partial<WizardState>) => void, again = 0) {
  const { sections: all, loading, error } = usePersonQuestions(templateIds, state.companyIds, again);
  const before = useRef(all);
  // Lists whose sections are all off keep their picks, but are neither shown, checked nor sent.
  const sections = listsInUse(all, plan);

  useEffect(() => {
    let people: PartyPicks = refreshedPicks(state.people, before.current, all);
    if (all.length > 0) before.current = all;
    let personAnswers: Record<string, OakDocPersonAnswers> = state.personAnswers;
    for (const section of all) {
      for (const company of section.companies) {
        if (people[company.companyId]?.[section.section] !== undefined) continue;
        const candidates = [...new Map([...company.officers, ...company.shareholders].map((party) => [party.key, party])).values()];
        const legacy = legacyAnswersToPicks(personAnswers[company.companyId]?.[section.section] ?? {}, candidates);
        const picks = legacy.picks.length > 0 ? (section.rule.single ? legacy.picks.slice(0, 1) : legacy.picks) : defaultPicks(section.rule, candidates);
        people = { ...people, [company.companyId]: { ...(people[company.companyId] ?? {}), [section.section]: picks } };
        if (Object.keys(legacy.answers).length > 0) {
          personAnswers = { ...personAnswers, [company.companyId]: { ...(personAnswers[company.companyId] ?? {}), [section.section]: legacy.answers } };
        }
      }
    }
    if (people !== state.people) {
      update({ people, personAnswers });
      onFilled?.({ people, personAnswers });
    }
    // Runs when a new set of lists arrives (and when a restored batch replaces the picks), not on every answer typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, state.people]);

  // Every officer and shareholder offered, by company: one person has one key.
  const listed = useMemo(() => {
    const byCompany = new Map<string, Map<string, Party>>();
    for (const section of all) {
      for (const company of section.companies) {
        const parties = byCompany.get(company.companyId) ?? new Map<string, Party>();
        for (const party of [...company.officers, ...company.shareholders]) parties.set(party.key, party);
        byCompany.set(company.companyId, parties);
      }
    }
    return byCompany;
  }, [all]);

  // The picked people who can still be shown. A person no longer on the company's lists drops out; a searched contact stays.
  const chosen = (companyId: string, tag: string): Party[] =>
    (state.people[companyId]?.[tag] ?? []).flatMap((key) => {
      const party = listed.get(companyId)?.get(key) ?? (key.startsWith("contact:") ? state.pickedContacts[key] : undefined);
      return party ? [party] : [];
    });

  const toggle = (companyId: string, tag: string, party: Party, single: boolean) => {
    const current = chosen(companyId, tag).map((item) => item.key);
    update({
      people: togglePick(state.people, { companyId, tag }, party.key, current, single),
      pickedContacts: party.sources.includes("contacts") ? { ...state.pickedContacts, [party.key]: party } : state.pickedContacts,
    });
  };

  // Everyone the record gives for a list again, as when the page opened.
  const pickRecord = (companyId: string, tag: string) => {
    const section = all.find((one) => one.section === tag);
    const company = section?.companies.find((one) => one.companyId === companyId);
    if (!section || !company) return;
    const candidates = [...new Map([...company.officers, ...company.shareholders].map((party) => [party.key, party])).values()];
    update({ people: { ...state.people, [companyId]: { ...state.people[companyId], [tag]: defaultPicks(section.rule, candidates) } } });
  };

  const answer = (companyId: string, tag: string, personKey: string, field: string, value: string) =>
    update({ personAnswers: setPersonAnswer(state.personAnswers, { companyId, section: tag, personKey, fieldKey: field }, value) });

  const people = peoplePayload(state.companyIds, sections, chosen);
  return {
    sections,
    loading,
    error,
    problems: pickProblems(sections, people),
    answerProblems: personAnswerProblems(sections, state.personAnswers, state.masterValues, chosen),
    chosen,
    toggle,
    pickRecord,
    answer,
    payload: { people, personAnswers: state.personAnswers },
  };
}
