"use client";

import { Card, DateInput, Field, Pill, TextInput } from "@/components/ui";
import { PERSON_INCLUDE_KEY } from "@/lib/templates/oak-doc/person-include-key";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

export interface WizardPersonAnswersProps {
  sections: PersonQuestionSection[];
  answers: Record<string, OakDocPersonAnswers>;
  /** What is wrong with the answers so far, in plain words. */
  problems: string[];
  onChange: (at: { companyId: string; section: string; personKey: string; fieldKey: string }, value: string) => void;
}

// Step 3, below the shared values: the questions a Word template asks about each person (the shares each person transfers, a certificate
// number), one set of boxes per person, for each company in the batch.
export function WizardPersonAnswers({ sections, answers, problems, onChange }: WizardPersonAnswersProps) {
  if (sections.length === 0) return null;
  return (
    <Card
      title="Answers about each person"
      subtitle="These templates ask something for each person listed. The answers are used only for that company. Tick the people to list; if you tick no one, everyone is listed."
      actions={problems.length === 0 ? <Pill tone="green">Ready</Pill> : <Pill tone="amber">Missing data</Pill>}
    >
      <div className="stack">
        {sections.map((section) =>
          section.companies.map((company) => (
            <div key={section.section + company.companyId} className="stack">
              <h3>
                {section.label} at {company.companyName}
              </h3>
              {company.people.map((person) => (
                <div key={person.key} className="stack">
                  <label>
                    <input
                      type="checkbox"
                      checked={answers[company.companyId]?.[section.section]?.[person.key]?.[PERSON_INCLUDE_KEY] === "yes"}
                      onChange={(event) => onChange({ companyId: company.companyId, section: section.section, personKey: person.key, fieldKey: PERSON_INCLUDE_KEY }, event.target.checked ? "yes" : "")}
                    />{" "}
                    <b>{person.name || "Unnamed person"}</b>
                  </label>
                  {section.fields.map((field) => {
                    const at = { companyId: company.companyId, section: section.section, personKey: person.key, fieldKey: field.key };
                    const value = answers[company.companyId]?.[section.section]?.[person.key]?.[field.key] ?? "";
                    const name = "person-" + company.companyId + "-" + section.section + "-" + person.key + "-" + field.key;
                    return (
                      <Field key={field.key} label={field.label + (field.required ? "" : " (optional)")}>
                        {field.type === "date" ? (
                          <DateInput name={name} value={value} onChange={(event) => onChange(at, event.target.value)} />
                        ) : (
                          <TextInput
                            name={name}
                            value={value}
                            maxLength={500}
                            inputMode={field.type === "text" ? undefined : "decimal"}
                            placeholder={field.type === "currency" ? "e.g. 1,000.00" : field.type === "number" ? "e.g. 100" : ""}
                            onChange={(event) => onChange(at, event.target.value)}
                          />
                        )}
                      </Field>
                    );
                  })}
                </div>
              ))}
            </div>
          )),
        )}
        {problems.length > 0 ? (
          <ul role="status" className="s">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}
