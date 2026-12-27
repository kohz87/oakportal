import { ownValue } from "@/lib/own-value";
import { useId } from "react";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { isIdName } from "@/lib/live-doc/is-id-name";
import type { LiveItemFields, LivePerson } from "@/lib/live-doc/live-state-schema";
import { personFieldLabel } from "@/lib/live-doc/person-field-label";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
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
  /** Whether a detail is still to be filled in, in a list that says so itself: then only what is missing or was typed is asked. */
  missing?: (name: string) => boolean;
  /** Said under the boxes. */
  hint?: string;
  onDetail: (name: string, value: string) => void;
}

// What the document prints about somebody who was added by hand: their role, typed or chosen, their ID number, and whatever else their record does not hold. Only this document
// gets it. An ID number that is known shows as its last letters, and one typed here is printed in its place.
export function AddedPersonDetails({ list, person, printed, roles, made, missing, hint, onDetail }: AddedPersonDetailsProps) {
  const id = useId();
  const asked = printed.filter((name) => {
    const field = ownValue(person.fields, name);
    return field && ((!missing && (name === "role" || isIdName(name))) || field.value === "" || field.source === "person");
  });
  if (asked.length === 0) return null;
  return (
    <div className="person-details">
      {asked.map((name) => {
        const { value } = person.fields[name]!;
        const label = personFieldLabel(list, name, made);
        const mark = answerMark(new Set((missing ? missing(name) : value === "" && !ownValue(made, name)?.optional) ? [name] : []), name, value);
        const kind = ownValue(made, name)?.type;
        if (kind && kind !== "text") return <PersonDateBox key={name} label={label} type={kind} mark={mark} value={value} onChange={(printed) => onDetail(name, printed)} />;
        if (name === "appointmentDate") return <PersonDateBox key={name} label={label} value={value} onChange={(printed) => onDetail(name, printed)} />;
        const masked = isIdName(name) && isMaskedId(value);
        const code = typedCodeProblem(value);
        return (
          <Field key={name} label={label} className={"mark-" + mark}>
            <TextInput
              name={id + name}
              value={masked ? "" : value}
              placeholder={masked ? value + " on record" : undefined}
              maxLength={500}
              list={name === "role" ? id + "roles" : undefined}
              autoComplete="off"
              aria-invalid={code ? true : undefined}
              onChange={(event) => onDetail(name, event.target.value)}
            />
            {code ? (
              <span className="form-error" role="alert">
                {code}
              </span>
            ) : null}
          </Field>
        );
      })}
      {hint ? <p className="sub">{hint}</p> : null}
      <datalist id={id + "roles"}>
        {roles.map((role) => (
          <option key={role} value={role} />
        ))}
      </datalist>
    </div>
  );
}
