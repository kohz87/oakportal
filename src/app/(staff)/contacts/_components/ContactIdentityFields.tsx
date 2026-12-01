import { CountedTextInput, Field, SelectInput, TextInput } from "@/components/ui";
import type { ContactFormInitial } from "./contact-form-initial";
import { FieldErrors } from "./FieldErrors";
import { idTypeSelectOptions } from "./id-type-select-options";

export interface ContactIdentityFieldsProps {
  contactType: string;
  initial?: ContactFormInitial;
  errors: Record<string, string[]>;
}

// Name, nationality and ID fields. Nationality and ID type reset to the new type's defaults when the contact type changes,
// and the saved ID number (and, for an individual, the company name) is cleared on save (the server does it), so it is never relabelled under the other kind of ID.
// Editing starts from the stored values; a new contact starts from the usual defaults.
export function ContactIdentityFields({ contactType, initial, errors }: ContactIdentityFieldsProps) {
  const corporate = contactType === "CORPORATE";
  const sameType = initial !== undefined && initial.contactType === contactType;
  const edit = initial && sameType ? { storedType: initial.identificationType || null } : null;
  const idTypeDefault = edit ? (edit.storedType ?? "") : corporate ? "UEN" : "NRIC";
  const nationalityDefault = initial && sameType ? initial.nationality : corporate ? "Singapore" : "Singaporean";
  const idPlaceholder = !initial?.idNumberMasked ? "" : sameType ? "Unchanged (" + initial.idNumberMasked + ")" : corporate ? "Saved number is cleared; type a new one" : "Saved number and company name are cleared; type a new number";
  return (
    <div className="grid contact-fields">
      <Field label={corporate ? "Name" : "Full name"}>
        <CountedTextInput name="fullName" limit={200} defaultValue={initial?.fullName ?? ""} required autoComplete="off" />
        <FieldErrors messages={errors.fullName} />
      </Field>
      <Field label="Nationality or country">
        <TextInput key={contactType} name="nationality" defaultValue={nationalityDefault} maxLength={100} />
        <FieldErrors messages={errors.nationality} />
      </Field>
      <Field label="ID type">
        <SelectInput
          key={contactType}
          name="identificationType"
          defaultValue={idTypeDefault}
          options={idTypeSelectOptions(contactType, edit)}
        />
        <FieldErrors messages={errors.identificationType} />
      </Field>
      <Field label="ID number">
        <TextInput name="idNumber" defaultValue="" placeholder={idPlaceholder} maxLength={40} autoComplete="off" />
        <FieldErrors messages={errors.idNumber} />
      </Field>
    </div>
  );
}
