import { DateInput, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { firstFieldError } from "../_lib/first-field-error";
import { ID_TYPE_OPTIONS, SHAREHOLDER_TYPE_OPTIONS } from "../_lib/party-options";
import type { PartyRowProps } from "../_lib/party-row-props";
import { FieldError } from "./FieldError";

// One shareholder of the add-company form: name, type, class, shares, percentage, ID and dates.
export function ShareholderRow({ position, values, errors }: PartyRowProps) {
  const name = (field: string) => "shareholders." + position + "." + field;
  const error = (field: string) => <FieldError name={[name(field)]} message={firstFieldError(errors, [name(field)])} />;
  return (
    <div className="grid co-field-grid">
      <Field label="Name">
        <TextInput name={name("name")} maxLength={200} defaultValue={values?.[name("name")]} autoComplete="off" />
        {error("name")}
      </Field>
      <Field label="Type">
        <SelectInput name={name("shareholderType")} options={SHAREHOLDER_TYPE_OPTIONS} defaultValue={values?.[name("shareholderType")] ?? "INDIVIDUAL"} />
        {error("shareholderType")}
      </Field>
      <Field label="Share class">
        <TextInput name={name("shareClass")} maxLength={40} defaultValue={values?.[name("shareClass")] ?? "ORDINARY"} />
        {error("shareClass")}
      </Field>
      <Field label="Number of shares">
        <TextInput name={name("numberOfShares")} inputMode="numeric" placeholder="50000" defaultValue={values?.[name("numberOfShares")]} />
        {error("numberOfShares")}
      </Field>
      <Field label="Percentage held">
        <TextInput name={name("percentageHeld")} inputMode="decimal" placeholder="50" defaultValue={values?.[name("percentageHeld")]} />
        {error("percentageHeld")}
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
      <Field label="Allotted on">
        <DateInput name={name("allotmentDate")} defaultValue={values?.[name("allotmentDate")]} />
        {error("allotmentDate")}
      </Field>
      <Field label="Address">
        <TextArea name={name("address")} rows={2} maxLength={2000} defaultValue={values?.[name("address")]} />
        {error("address")}
      </Field>
      <label className="field">
        <span>Nominee</span>
        <span className="acts">
          <input type="checkbox" name={name("isNominee")} defaultChecked={values?.[name("isNominee")] === "on"} /> Holds the shares for someone else
        </span>
      </label>
    </div>
  );
}
