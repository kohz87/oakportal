import { addedPick } from "@/lib/templates/party/added-pick";
import { listsOfTemplate } from "@/lib/templates/party/lists-of-template";
import { offeredTo } from "@/lib/templates/party/offered-to";
import type { Party } from "@/lib/templates/party/party-types";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { AddPerson } from "../../_live/_components/AddPerson";
import type { DocumentAt } from "../_lib/document-at";
import { documentAnswers } from "../_lib/document-answers";
import { setOwnAnswer } from "../_lib/set-own-answer";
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

// The lists of people of a Word template, which has no page here to show them in: a picker for each, Add person for anybody the list does not offer, and what each picked
// person is asked.
export function SetupWordPeople({ at, company, state, change, problems }: SetupWordPeopleProps) {
  const { companyId, templateId } = at;
  const sections = listsOfTemplate(company.lists, templateId).filter((section) => section.usedBy.length > 0);
  const { people, personAnswers } = documentAnswers(state, at, company.defaults);
  const chosen = (_company: string, tag: string) => {
    const known = [...sections.filter(({ section }) => section === tag).flatMap((section) => section.companies.flatMap(offeredTo)), ...(company.everyone ?? []), ...Object.values(state.pickedContacts)];
    return (people[tag] ?? []).map(pickRecordKey).map((key) => known.find((party) => party.key === key) ?? { key, name: "Someone from the contacts", roles: [], sources: [], corporate: false });
  };
  const toggle = (tag: string, party: Party, pick: string, single: boolean) =>
    void change((now) => ({
      ...now,
      own: setOwnAnswer(now.own, at, "people", tag, togglePick(documentAnswers(now, at, company.defaults).people[tag] ?? [], pick, single)),
      pickedContacts: party.sources.includes("contacts") ? { ...now.pickedContacts, [party.key]: party } : now.pickedContacts,
    }));
  return (
    <PeopleCard
      sections={sections}
      chosen={chosen}
      answers={{ [companyId]: personAnswers }}
      problems={Object.entries(problems).flatMap(([key, message]) => (sections.some(({ section }) => section === key) ? [{ companyId, tag: key, message }] : []))}
      answerProblems={Object.entries(problems).flatMap(([about, message]) => {
        const [section, personKey, key] = about.split("\n");
        return key === undefined ? [] : [{ companyId, section: section!, personKey: personKey!, key, message }];
      })}
      loading={false}
      error={null}
      onToggle={(_company, tag, party, single) => toggle(tag, party, party.key, single)}
      onAnswer={(_company, section, personKey, fieldKey, value) => void change((now) => setPersonAnswer(now, at, { section, personKey, fieldKey }, value, company.defaults))}
      under={({ section: tag, label, rule }) => {
        if (rule.single) return null;
        const offered = sections.filter(({ section }) => section === tag).flatMap((section) => section.companies.flatMap(offeredTo));
        const chosenKeys = (people[tag] ?? []).map(pickRecordKey);
        return (
          <AddPerson
            title={label}
            name={"word-" + tag}
            others={(company.everyone ?? []).filter((party) => !offered.some((one) => one.key === party.key) && !chosenKeys.includes(party.key))}
            chosenKeys={chosenKeys}
            onAdd={(party) => toggle(tag, party, offered.some((one) => one.key === party.key) ? party.key : addedPick(party.key), false)}
          />
        );
      }}
    />
  );
}
