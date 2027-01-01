import { CountedTextInput, Field, SelectInput, TextInput } from "@/components/ui";
import { CountrySelect } from "../../_shared/CountrySelect";
import type { ResponseContact } from "@/server/contacts/from-response/response-contact";
import type { ContactFormInitial } from "./contact-form-initial";
import { FieldErrors } from "./FieldErrors";
import { idTypeSelectOptions } from "./id-type-select-options";

export interface ContactIdentityFieldsProps {
  contactType: string;
  initial?: ContactFormInitial;
  filled?: ResponseContact;
  errors: Record<string, string[]>;
}

// Name, nationality (or country of incorporation) and ID fields. The ID type resets to the new type's default when the contact type changes,
// and the saved ID number (and, for an individual, the company name) is cleared on save (the server does it), so it is never relabelled under the other kind of ID.
// Editing starts from the stored values; a new contact starts empty except for the usual ID type, or with what a form submission gives (filled), whose ID number shows as its mask and is read on the server. The country is chosen from a list.
export function ContactIdentityFields({ contactType, initial, filled, errors }: ContactIdentityFieldsProps) {
  const corporate = contactType === "CORPORATE";
  const sameType = initial !== undefined && initial.contactType === contactType;
  const given = filled && filled.contactType === contactType ? filled : null;
  const edit = given ? (given.idNumberMasked && !given.identificationType ? { storedType: null } : null) : initial && sameType ? { storedType: initial.identificationType || null } : null;
  const idTypeDefault = edit ? (edit.storedType ?? "") : given?.identificationType || (corporate ? "UEN" : "NRIC");
  const countryDefault = initial && sameType ? initial.nationality : (given?.nationality ?? "");
  const idPlaceholder = given?.idNumberMasked ? given.idNumberMasked + ", from the submission" : !initial?.idNumberMasked ? "" : sameType ? "Unchanged (" + initial.idNumberMasked + ")" : corporate ? "Saved number is cleared; type a new one" : "Saved number and company name are cleared; type a new number";
  return (
    <div className="grid contact-fields">
      <Field label={corporate ? "Name" : "Full name"}>
        <CountedTextInput name="fullName" limit={200} defaultValue={initial?.fullName ?? filled?.fullName ?? ""} required autoComplete="off" />
        <FieldErrors name="fullName" messages={errors.fullName} />
      </Field>
      <Field label={corporate ? "Country of incorporation" : "Nationality"}>
        <CountrySelect key={contactType} name="nationality" defaultValue={countryDefault} />
        <FieldErrors name="nationality" messages={errors.nationality} />
      </Field>
      <Field label="ID type">
        <SelectInput
          key={contactType}
          name="identificationType"
          defaultValue={idTypeDefault}
          options={idTypeSelectOptions(contactType, edit)}
        />
        <FieldErrors name="identificationType" messages={errors.identificationType} />
      </Field>
      <Field label={corporate ? "UEN or registration number" : "ID number"}>
        <TextInput key={contactType} name="idNumber" defaultValue={given?.uen ?? ""} placeholder={idPlaceholder} maxLength={40} autoComplete="off" />
        <FieldErrors name="idNumber" messages={errors.idNumber} />
      </Field>
    </div>
  );
}
