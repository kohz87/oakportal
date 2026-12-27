"use client";

import { Button } from "@/components/ui/Button";
import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import type { Party } from "@/lib/templates/party/party-types";
import { personFieldsAsked } from "../_lib/person-fields-asked";
import { PersonAnswerBoxes } from "./PersonAnswerBoxes";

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

// One picked person: name and posts, the questions each is asked, and Remove.
export function PickedPersonRow({ party, fields, answers, idPrefix, problems, onAnswer, onRemove }: PickedPersonRowProps) {
  return (
    <article className="picked-person">
      <header className="picked-person-head">
        <div>
          <strong>{party.name}</strong>
          {party.roles.length > 0 || party.detail ? <span className="sub"> · {[...party.roles, ...(party.detail ? [party.detail] : [])].join(", ")}</span> : null}
        </div>
        <Button size="sm" onClick={onRemove} aria-label={"Remove " + party.name}>
          Remove
        </Button>
      </header>
      <PersonAnswerBoxes fields={personFieldsAsked(fields, party)} answers={answers} idPrefix={idPrefix} problems={problems} onAnswer={onAnswer} />
    </article>
  );
}
