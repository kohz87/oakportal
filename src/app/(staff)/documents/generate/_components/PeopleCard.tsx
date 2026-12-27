"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { FieldWarning } from "@/components/ui/FieldWarning";
import { Pill } from "@/components/ui/Pill";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { Party } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { PartyPicker } from "./PartyPicker";
import { needsPersonRow } from "../_lib/needs-person-row";
import { PickedPersonRow } from "./PickedPersonRow";

export interface PeopleCardProps {
  sections: PersonQuestionSection[];
  chosen: (companyId: string, tag: string) => Party[];
  answers: Record<string, OakDocPersonAnswers>;
  /** Lists still needing a choice; shown under the list they belong to. */
  problems: { companyId: string; tag: string; message: string }[];
  /** What is wrong with the answers about the picked people; one about a typed answer is shown under that person's field. */
  answerProblems?: { companyId: string; section: string; key: string; personKey?: string; message: string }[];
  loading: boolean;
  error: string | null;
  onToggle: (companyId: string, tag: string, party: Party, single: boolean) => void;
  onAnswer: (companyId: string, tag: string, personKey: string, field: string, value: string) => void;
  /** What else stands under a list. */
  under?: (section: PersonQuestionSection) => ReactNode;
}

// The People card: for each section and company, a picker for who is listed and the questions for each picked person. Nobody is listed
// until picked, except where the template says everyone.
export function PeopleCard({ sections, chosen, answers, problems, answerProblems = [], loading, error, onToggle, onAnswer, under }: PeopleCardProps) {
  if (!loading && !error && sections.length === 0) return null;
  const missing = problems.length > 0 || answerProblems.length > 0;
  // A typed answer that is wrong sits under its field. A blank one still needed, and a total that does not add up, go at the foot, so
  // picking someone does not turn their empty fields red.
  const underField = answerProblems.filter((problem) => (answers[problem.companyId]?.[problem.section]?.[problem.personKey ?? ""]?.[problem.key] ?? "").trim() !== "");
  const whole = answerProblems.filter((problem) => !underField.includes(problem));
  return (
    <Card
      id="people"
      title="People"
      subtitle="Choose who each list names. Only the people you pick are asked their details."
      actions={loading ? undefined : <Pill tone={error || missing ? "amber" : "green"}>{error ? "Not loaded" : missing ? "Missing data" : "Ready"}</Pill>}
    >
      {loading ? <p className="sub">Loading people…</p> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {sections.map((section) =>
        section.companies.map((company) => {
          const picked = chosen(company.companyId, section.section);
          const idPrefix = "people-" + company.companyId + "-" + section.section + "-";
          return (
            <div key={company.companyId + section.section} className="people-block" data-live-list={section.section}>
              <h3 className="people-heading">
                {section.label} · {company.companyName}
              </h3>
              <PartyPicker
                heading={section.label + " for " + company.companyName}
                rule={section.rule}
                officers={company.officers}
                shareholders={company.shareholders}
                chosenKeys={picked.map((party) => party.key)}
                onToggle={(party) => onToggle(company.companyId, section.section, party, section.rule.single)}
              />
              {picked.filter((party) => needsPersonRow(party, section, company)).map((party) => (
                <PickedPersonRow
                  problems={Object.fromEntries(
                    underField
                      .filter((problem) => problem.companyId === company.companyId && problem.section === section.section && problem.personKey === party.key)
                      .map((problem) => [problem.key, problem.message]),
                  )}
                  key={party.key}
                  party={party}
                  fields={section.fields}
                  answers={answers[company.companyId]?.[section.section]?.[party.key] ?? {}}
                  idPrefix={idPrefix + party.key.replace(/[^a-z0-9]/gi, "-") + "-"}
                  onAnswer={(field, value) => onAnswer(company.companyId, section.section, party.key, field, value)}
                  onRemove={() => onToggle(company.companyId, section.section, party, section.rule.single)}
                />
              ))}
              {under?.(section)}
              {problems
                .filter((problem) => problem.companyId === company.companyId && problem.tag === section.section)
                .map((problem) => (
                  <FieldWarning key={problem.message}>{problem.message}</FieldWarning>
                ))}
            </div>
          );
        }),
      )}
      {whole.length > 0 ? (
        <ul role="status" className="sub">
          {whole.map((problem) => (
            <li key={problem.message}>{problem.message}</li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
