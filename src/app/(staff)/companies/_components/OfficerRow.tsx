import { DateInput, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { firstFieldError } from "../_lib/first-field-error";
import { ID_TYPE_OPTIONS, OFFICER_ROLE_OPTIONS } from "../_lib/party-options";
import type { PartyRowProps } from "../_lib/party-row-props";
import { FieldError } from "./FieldError";

// One officer of the add-company form: role, name, ID, nationality, appointment date and address.
export function OfficerRow({ position, values, errors }: PartyRowProps) {
  const name = (field: string) => "officers." + position + "." + field;
  const error = (field: string) => <FieldError name={[name(field)]} message={firstFieldError(errors, [name(field)])} />;
  return (
    <div className="grid co-field-grid">
      <Field label="Role">
        <SelectInput name={name("role")} options={OFFICER_ROLE_OPTIONS} defaultValue={values?.[name("role")] ?? "DIRECTOR"} />
        {error("role")}
      </Field>
      <Field label="Full name">
        <TextInput name={name("name")} maxLength={200} defaultValue={values?.[name("name")]} autoComplete="off" />
        {error("name")}
      </Field>
      <Field label="ID type">
        <SelectInput name={name("identificationType")} options={ID_TYPE_OPTIONS} defaultValue={values?.[name("identificationType")] ?? ""} />
        {error("identificationType")}
      </Field>
      <Field label="ID number">
        <TextInput name={name("idNumber")} maxLength={40} defaultValue={values?.[name("idNumber")]} autoComplete="off" />
        {error("idNumber")}
      </Field>
      <Field label="Nationality">
        <TextInput name={name("nationality")} maxLength={200} defaultValue={values?.[name("nationality")]} />
        {error("nationality")}
      </Field>
      <Field label="Appointed on">
        <DateInput name={name("appointmentDate")} defaultValue={values?.[name("appointmentDate")]} />
        {error("appointmentDate")}
      </Field>
      <Field label="Address">
        <TextArea name={name("address")} rows={2} maxLength={2000} defaultValue={values?.[name("address")]} />
        {error("address")}
      </Field>
    </div>
  );
}
