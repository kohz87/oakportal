import { PERSON_GROUPS, PERSON_HEADING_LABELS, type PersonGroup } from "@/lib/templates/company-answers/company-answer-types";

export interface PersonGroupsFieldProps {
  /** The groups that are ticked; none means anybody. */
  chosen: readonly string[];
  disabled?: boolean;
  onChange: (groups: PersonGroup[]) => void;
}

// Who may be picked for a question that asks for a person.
export function PersonGroupsField({ chosen, disabled = false, onChange }: PersonGroupsFieldProps) {
  return (
    <fieldset className="field field-type-people">
      <legend>Who may be picked</legend>
      {PERSON_GROUPS.map((group) => (
        <label key={group} className="check-row">
          <input type="checkbox" disabled={disabled} checked={chosen.includes(group)} onChange={(event) => onChange(PERSON_GROUPS.filter((item) => (item === group ? event.target.checked : chosen.includes(item))))} />
          <span>{PERSON_HEADING_LABELS[group]}</span>
        </label>
      ))}
      <p className="foot-note">Tick none to allow anyone.</p>
    </fieldset>
  );
}
