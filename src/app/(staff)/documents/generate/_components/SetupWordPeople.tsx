import { offeredTo } from "@/lib/templates/party/offered-to";
import type { DocumentAt } from "../_lib/document-at";
import { setPersonAnswer } from "../_lib/set-person-answer";
import type { OpenedCompany } from "../_lib/setup-types";
import { togglePick } from "../_lib/toggle-pick";
import type { WizardState } from "../_lib/wizard-types";
import { PeopleCard } from "./PeopleCard";

export interface SetupWordPeopleProps {
  at: DocumentAt;
  company: OpenedCompany;
  state: WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  problems: Readonly<Record<string, string>>;
}

// The lists of people of a Word template, which has no page here to show them in: a picker for each, and what each picked person is asked.
export function SetupWordPeople({ at: { companyId, templateId }, company, state, change, problems }: SetupWordPeopleProps) {
  const sections = company.lists.filter((section) => section.usedBy.some((use) => use.templateId === templateId));
  const keysOf = (now: WizardState, tag: string) => now.people[companyId]?.[tag] ?? [];
  const chosen = (_company: string, tag: string) => {
    const known = [...sections.filter(({ section }) => section === tag).flatMap((section) => section.companies.flatMap(offeredTo)), ...Object.values(state.pickedContacts)];
    return keysOf(state, tag).flatMap((key) => known.find((party) => party.key === key) ?? { key, name: "Someone from the contacts", roles: [], sources: [], corporate: false });
  };
  return (
    <PeopleCard
      sections={sections}
      chosen={chosen}
      answers={state.personAnswers}
      problems={Object.entries(problems).flatMap(([key, message]) => (sections.some(({ section }) => section === key) ? [{ companyId, tag: key, message }] : []))}
      answerProblems={Object.entries(problems).flatMap(([at, message]) => {
        const [section, personKey, key] = at.split("\n");
        return key === undefined ? [] : [{ companyId, section: section!, personKey: personKey!, key, message }];
      })}
      loading={false}
      error={null}
      onToggle={(_company, tag, party, single) => void change((now) => ({ ...now, people: togglePick(now.people, { companyId, tag }, party.key, keysOf(now, tag), single), pickedContacts: party.sources.includes("contacts") ? { ...now.pickedContacts, [party.key]: party } : now.pickedContacts }))}
      onAnswer={(_company, section, personKey, fieldKey, value) => void change((now) => ({ ...now, personAnswers: setPersonAnswer(now.personAnswers, { companyId, section, personKey, fieldKey }, value) }))}
    />
  );
}
