import { DateInput, Field, TextArea, TextInput } from "@/components/ui";
import { firstFieldError } from "../_lib/first-field-error";
import type { PartyRowProps } from "../_lib/party-row-props";
import { FieldError } from "./FieldError";

// One charge of the add-company form: the holder, number, type, amount secured in dollars and registration date.
export function ChargeRow({ position, values, errors }: PartyRowProps) {
  const name = (field: string) => "charges." + position + "." + field;
  const error = (field: string, keys: readonly string[] = [name(field)]) => <FieldError name={keys} message={firstFieldError(errors, keys)} />;
  return (
    <div className="grid co-field-grid">
      <Field label="Charge holder">
        <TextInput name={name("chargeHolderName")} maxLength={200} defaultValue={values?.[name("chargeHolderName")]} autoComplete="off" />
        {error("chargeHolderName")}
      </Field>
      <Field label="Charge number">
        <TextInput name={name("chargeNumber")} maxLength={200} defaultValue={values?.[name("chargeNumber")]} />
        {error("chargeNumber")}
      </Field>
      <Field label="Type">
        <TextInput name={name("chargeType")} maxLength={200} placeholder="Debenture" defaultValue={values?.[name("chargeType")]} />
        {error("chargeType")}
      </Field>
      <Field label="Amount secured (S$)">
        <TextInput name={name("amountSecured")} inputMode="decimal" placeholder="250000.00" defaultValue={values?.[name("amountSecured")]} />
        {error("amountSecured", [name("amountSecuredCents")])}
      </Field>
      <Field label="Registered on">
        <DateInput name={name("registrationDate")} todayShortcut={false} defaultValue={values?.[name("registrationDate")]} />
        {error("registrationDate")}
      </Field>
      <Field label="Description">
        <TextArea name={name("description")} rows={2} maxLength={2000} defaultValue={values?.[name("description")]} />
        {error("description")}
      </Field>
    </div>
  );
}
