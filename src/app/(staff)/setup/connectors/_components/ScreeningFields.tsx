import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The sign-in to Sentroweb that a check uses, the same three things as on its own sign-in page.
export function ScreeningFields({ values, secretsSet, errors }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Base address">
        <TextInput name="baseUrl" type="url" defaultValue={fieldText(values, "baseUrl") || "https://sentroweb.ingenique.net"} required />
        <FieldMessages name="baseUrl" messages={errors.baseUrl} />
      </Field>
      <Field label="Company registration no.">
        <TextInput name="accountId" defaultValue={fieldText(values, "accountId")} autoComplete="off" required maxLength={100} />
        <FieldMessages name="accountId" messages={errors.accountId} />
      </Field>
      <Field label="Username">
        <TextInput name="username" defaultValue={fieldText(values, "username")} autoComplete="off" required maxLength={255} />
        <FieldMessages name="username" messages={errors.username} />
      </Field>
      <SecretField name="password" label="Password" isSet={secretsSet.password === true} errors={errors.password} />
    </>
  );
}
