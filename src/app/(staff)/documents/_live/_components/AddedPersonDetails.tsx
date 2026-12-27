import { ownValue } from "@/lib/own-value";
import { useId } from "react";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { isIdName } from "@/lib/live-doc/is-id-name";
import type { LiveItemFields, LivePerson } from "@/lib/live-doc/live-state-schema";
import { personFieldLabel } from "@/lib/live-doc/person-field-label";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { answerMark } from "../_lib/answer-mark";
import { PersonDateBox } from "./PersonDateBox";

export interface AddedPersonDetailsProps {
  list: string;
  person: LivePerson;
  /** What the text prints about each person of the list (printedPersonDetails). */
  printed: readonly string[];
  /** The posts the list is for, to choose the role from. */
  roles: readonly string[];
  /** The questions about each person that were made in its template. */
  made?: LiveItemFields;
  onDetail: (name: string, value: string) => void;
}

// What the document prints about somebody who was added by hand: their role, typed or chosen, their ID number, and whatever else their record does not hold. Only this document
// gets it. An ID number that is known shows as its last letters, and one typed here is printed in its place.
export function AddedPersonDetails({ list, person, printed, roles, made, onDetail }: AddedPersonDetailsProps) {
  const id = useId();
  const asked = printed.filter((name) => {
    const field = ownValue(person.fields, name);
    return field && (name === "role" || isIdName(name) || field.value === "" || field.source === "person");
  });
  if (asked.length === 0) return null;
  return (
    <div className="person-details">
      {asked.map((name) => {
        const { value } = person.fields[name]!;
        const label = personFieldLabel(list, name, made);
        if (name === "appointmentDate") return <PersonDateBox key={name} label={label} value={value} onChange={(printed) => onDetail(name, printed)} />;
        const masked = isIdName(name) && isMaskedId(value);
        const mark = answerMark(new Set(value === "" && !ownValue(made, name)?.optional ? [name] : []), name, value);
        return (
          <Field key={name} label={label} className={"mark-" + mark}>
            <TextInput
              name={id + name}
              value={masked ? "" : value}
              placeholder={masked ? value + " on record" : undefined}
              maxLength={500}
              list={name === "role" ? id + "roles" : undefined}
              autoComplete="off"
              onChange={(event) => onDetail(name, event.target.value)}
            />
          </Field>
        );
      })}
      <datalist id={id + "roles"}>
        {roles.map((role) => (
          <option key={role} value={role} />
        ))}
      </datalist>
    </div>
  );
}
