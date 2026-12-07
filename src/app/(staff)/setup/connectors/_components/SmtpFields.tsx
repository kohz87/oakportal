import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// Settings for the SMTP server that sends mail once email sending is switched on.
export function SmtpFields({ values, secretsSet, errors }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Host">
        <TextInput name="host" defaultValue={fieldText(values, "host")} required maxLength={255} />
        <FieldMessages name="host" messages={errors.host} />
      </Field>
      <Field label="Port">
        <TextInput name="port" inputMode="numeric" defaultValue={fieldText(values, "port") || "587"} required />
        <FieldMessages name="port" messages={errors.port} />
      </Field>
      <label className="field">
        <span>
          <input type="checkbox" name="secure" defaultChecked={values.secure === true} /> Use TLS from the start (port 465)
        </span>
      </label>
      <Field label="User name">
        <TextInput name="user" defaultValue={fieldText(values, "user")} maxLength={255} />
        <FieldMessages name="user" messages={errors.user} />
      </Field>
      <SecretField name="pass" label="Password" isSet={secretsSet.pass === true} optional errors={errors.pass} />
      <Field label="From address">
        <TextInput name="fromAddress" type="email" defaultValue={fieldText(values, "fromAddress")} required />
        <FieldMessages name="fromAddress" messages={errors.fromAddress} />
      </Field>
      <Field label="From name">
        <TextInput name="fromName" defaultValue={fieldText(values, "fromName")} maxLength={120} />
        <FieldMessages name="fromName" messages={errors.fromName} />
      </Field>
    </>
  );
}
