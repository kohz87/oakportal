import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The Microsoft Entra app registration every Microsoft 365 feature signs in with.
export function AppRegistrationFields({ values, secretsSet, errors }: ConnectorFieldProps) {
  return (
    <fieldset className="fs">
      <legend>App registration</legend>
      <Field label="Tenant ID">
        <TextInput name="tenantId" defaultValue={fieldText(values, "tenantId")} required />
        <FieldMessages name="tenantId" messages={errors.tenantId} />
      </Field>
      <Field label="Client ID">
        <TextInput name="clientId" defaultValue={fieldText(values, "clientId")} required />
        <FieldMessages name="clientId" messages={errors.clientId} />
      </Field>
      <SecretField name="clientSecret" label="Client secret" isSet={secretsSet.clientSecret === true} errors={errors.clientSecret} />
    </fieldset>
  );
}
