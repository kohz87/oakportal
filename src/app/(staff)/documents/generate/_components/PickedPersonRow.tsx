"use client";

import { Button } from "@/components/ui/Button";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import type { OakDocPersonField, OakDocPersonFieldType } from "@/lib/templates/oak-doc/person-field-types";
import type { Party } from "@/lib/templates/party/party-types";
import { FieldInput } from "./FieldInput";

const FIELD_TYPE: Record<OakDocPersonFieldType, FieldType> = { text: "text", number: "number", currency: "currency", date: "date" };

export interface PickedPersonRowProps {
  party: Party;
  fields: OakDocPersonField[];
  answers: Record<string, string>;
  idPrefix: string;
  /** What is wrong with this person's answers, by field. */
  problems?: Readonly<Record<string, string>>;
  onAnswer: (field: string, value: string) => void;
  onRemove: () => void;
}

// One picked person: name and posts, the questions each is asked, and Remove. A question for companies only (the authorised signatory) is asked only of a company.
export function PickedPersonRow({ party, fields, answers, idPrefix, problems = {}, onAnswer, onRemove }: PickedPersonRowProps) {
  const asked = fields.filter((field) => !(field.corporateOnly || field.key === "authorised_signatory") || party.corporate);
  return (
    <article className="picked-person">
      <header className="picked-person-head">
        <div>
          <strong>{party.name}</strong>
          {party.roles.length > 0 ? <span className="sub"> · {party.roles.join(", ")}</span> : null}
        </div>
        <Button size="sm" onClick={onRemove} aria-label={"Remove " + party.name}>
          Remove
        </Button>
      </header>
      {asked.map((field) => {
        const spec: FieldSpec = { key: field.key, label: field.label, type: FIELD_TYPE[field.type], choices: [], source: "stored" };
        const label = field.label + (field.required ? "" : " (optional)");
        return (
          <FieldInput key={field.key} spec={{ ...spec, label }} problem={problems[field.key]} name={idPrefix + field.key} value={answers[field.key] ?? ""} onChange={(value) => onAnswer(field.key, value)} />
        );
      })}
    </article>
  );
}
