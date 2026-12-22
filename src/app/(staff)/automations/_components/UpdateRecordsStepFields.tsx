import { Field, FieldWarning, SelectInput, TogglePill } from "@/components/ui";

export interface UpdateRecordsSettings {
  contactMatch: "email" | "email_or_id";
  proposeNewContact: boolean;
  companyFrom: string;
  autoApply: "off" | "fill_blank";
}

export interface AnswerChoice {
  key: string;
  label: string;
}

export interface UpdateRecordsStepFieldsProps {
  settings: UpdateRecordsSettings;
  // The text questions of the form, for choosing the question a company UEN comes from.
  answerChoices: readonly AnswerChoice[];
  readOnly: boolean;
  onChange: (patch: Partial<UpdateRecordsSettings>) => void;
}

// The settings of "Update records from the response": how to find the contact, whether a new contact is proposed, where the company comes
// from, and the auto-apply switch. Every change still goes through intake, and the warning says what auto-apply does.
export function UpdateRecordsStepFields({ settings, answerChoices, readOnly, onChange }: UpdateRecordsStepFieldsProps) {
  const companyOptions = [
    { value: "draft", label: "The company the form was started from" },
    { value: "contact", label: "The contact's only company" },
    ...answerChoices.map((choice) => ({ value: "answer:" + choice.key, label: "The company named in: " + choice.label })),
  ];
  // A saved question that is no longer on the form is shown as such, not as another choice.
  if (!companyOptions.some((option) => option.value === settings.companyFrom)) {
    companyOptions.push({ value: settings.companyFrom, label: "A question that is not on the form" });
  }
  return (
    <div className="stack">
      <Field label="Find the contact by">
        <SelectInput
          aria-label="Find the contact by"
          disabled={readOnly}
          value={settings.contactMatch}
          options={[
            { value: "email", label: "Email address" },
            { value: "email_or_id", label: "Email address, or ID number" },
          ]}
          onChange={(event) => onChange({ contactMatch: event.target.value as UpdateRecordsSettings["contactMatch"] })}
        />
      </Field>
      <TogglePill
        label="Propose a new contact when none matches"
        description="A person accepts it in intake."
        checked={settings.proposeNewContact}
        disabled={readOnly}
        onChange={(checked) => onChange({ proposeNewContact: checked })}
      />
      <Field label="Company">
        <SelectInput
          aria-label="Company"
          disabled={readOnly}
          value={settings.companyFrom}
          options={companyOptions}
          onChange={(event) => onChange({ companyFrom: event.target.value })}
        />
      </Field>
      <TogglePill
        label="Fill in empty fields automatically"
        description="Nationality, address, industry code or registration date, only where empty."
        checked={settings.autoApply === "fill_blank"}
        disabled={readOnly}
        onChange={(checked) => onChange({ autoApply: checked ? "fill_blank" : "off" })}
      />
      {settings.autoApply === "fill_blank" ? (
        <FieldWarning>Fills these in without a person checking, only on a contact or company this automation linked itself. Everything else goes to intake.</FieldWarning>
      ) : null}
    </div>
  );
}
