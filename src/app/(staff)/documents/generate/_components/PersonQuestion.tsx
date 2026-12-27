"use client";

import { ownValue } from "@/lib/own-value";
import { Field } from "@/components/ui/Field";
import { SelectInput, type SelectOption } from "@/components/ui/SelectInput";
import { TextInput } from "@/components/ui/TextInput";
import { PERSON_HEADING_LABELS, type CompanyAnswer, type CompanySource, type PersonQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";
import { currentCompanyAnswer } from "@/lib/templates/company-answers/current-company-answer";
import { peopleForQuestion } from "@/lib/templates/company-answers/people-for-question";
import { personOptionLabels } from "@/lib/templates/company-answers/person-option-labels";
import type { Party } from "@/lib/templates/party/party-types";
import type { AnswerMark } from "../../_live/_lib/answer-mark";
import { personDetailsText } from "../_lib/person-details-text";
import { FieldInput } from "./FieldInput";
import { PartyContactSearch } from "./PartyContactSearch";

const OTHER = "other";

export interface PersonQuestionProps {
  question: PersonQuestionSpec;
  source: CompanySource;
  answer: CompanyAnswer | undefined;
  /** The picked person's other details as they print, by field; empty until they are known. */
  details: Readonly<Record<string, string>>;
  /** People found by searching the contacts, by key. */
  contacts: Readonly<Record<string, Party>>;
  /** Unique on the page. */
  name: string;
  /** What is wrong with a typed detail, by its key. */
  problems: Readonly<Record<string, string>>;
  /** How the question and each of its details stand, by key, beside a document that is being edited. */
  markOf?: (key: string) => AnswerMark;
  onAnswer: (answer: CompanyAnswer, found?: Party) => void;
}

// One person, picked from the company's current people under their headings, or Someone else: found in contacts or typed. A picked person
// fills their other details too; a typed one is asked for them.
export function PersonQuestion({ question, source, answer, details, contacts, name, problems, markOf, onAnswer }: PersonQuestionProps) {
  const groups = peopleForQuestion(question, source.people);
  const labels = personOptionLabels(groups.flatMap((group) => group.people));
  const current = currentCompanyAnswer(question, source, answer, contacts);
  const picked = current && "person" in current ? current.person : null;
  const found = picked && !labels.has(picked) ? contacts[picked] : undefined;
  const typed = current && "text" in current ? current : null;
  // With nobody to list there is nothing to choose from, so the boxes for someone else are open from the start.
  const open = typed !== null || (groups.length === 0 && !picked);
  const options: SelectOption[] = [
    { value: "", label: "Choose" },
    ...groups.flatMap((group) => group.people.map((person) => ({ value: person.key, label: labels.get(person.key) ?? person.name, group: PERSON_HEADING_LABELS[group.heading] }))),
    ...(found ? [{ value: found.key, label: found.name + (found.detail ? " · " + found.detail : ""), group: "Found in contacts" }] : []),
    { value: OTHER, label: "Someone else" },
  ];
  // Kept with the pick: a listed person counts only while they are on the list.
  const mark = markOf?.(question.key);
  const wrong = ownValue(problems, question.key);
  // Somebody is picked, and a detail the document needs of them is not known.
  const lacks = picked !== null && question.details.some(({ key }) => markOf?.(key) === "open");
  const pick = (key: string): CompanyAnswer => ({ person: key, origin: labels.has(key) ? "listed" : "other" });
  const type = (text: string, details = typed?.details) => onAnswer({ text, ...(details ? { details } : {}) });
  return (
    <div className="company-question">
      {groups.length > 0 || found ? (
        <Field label={question.label} className={mark && "mark-" + (lacks ? "open" : mark)}>
          <SelectInput
            name={name}
            value={picked ?? (open ? OTHER : "")}
            options={options}
            onChange={(event) => {
              const value = event.target.value;
              onAnswer(value === "" ? { none: true } : value === OTHER ? { text: "" } : pick(value));
            }}
          />
        </Field>
      ) : null}
      {picked && question.details.length > 0 ? <p className="foot-note">{personDetailsText(question, details)}</p> : null}
      {open ? (
        <div className="company-question-other">
          <Field label={groups.length > 0 ? "Type a name" : question.label} className={mark && "mark-" + mark}>
            <TextInput name={name + "-typed"} value={typed?.text ?? ""} maxLength={500} placeholder="Name as it should print" aria-invalid={wrong ? true : undefined} onChange={(event) => type(event.target.value)} />
            {wrong ? (
              <span className="form-error" role="alert" data-field-error>
                {wrong}
              </span>
            ) : null}
          </Field>
          {source.contactsHidden ? null : (
            <PartyContactSearch
              chosenKeys={[]}
              single
              name={name + "-contact"}
              label={"Contacts for " + question.label}
              hideCompanies={question.peopleOnly}
              onToggle={(party) => onAnswer(pick(party.key), party)}
            />
          )}
          {typed && typed.text.trim() !== ""
            ? question.details.map((detail) => (
                <FieldInput
                  key={detail.key}
                  spec={detail}
                  name={name + "-" + detail.key}
                  value={typed.details?.[detail.key] ?? ""}
                  problem={problems[detail.key]}
                  mark={markOf?.(detail.key)}
                  placeholder="Can stay blank for now"
                  onChange={(value) => type(typed.text, { ...typed.details, [detail.key]: value })}
                />
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
}
