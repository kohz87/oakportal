import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// Microsoft Graph app credentials and the site (and library) to store client folders in.
export function SharePointFields({ values, secretsSet }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Tenant ID">
        <TextInput name="tenantId" defaultValue={fieldText(values, "tenantId")} required />
      </Field>
      <Field label="Client ID">
        <TextInput name="clientId" defaultValue={fieldText(values, "clientId")} required />
      </Field>
      <SecretField name="clientSecret" label="Client secret" isSet={secretsSet.clientSecret === true} />
      <Field label="Site ID">
        <TextInput name="siteId" defaultValue={fieldText(values, "siteId")} required />
      </Field>
      <Field label="Library ID (optional)">
        <TextInput name="driveId" defaultValue={fieldText(values, "driveId")} placeholder="Blank uses the site's default library" />
      </Field>
      <p className="foot-note">Client folders are created under Clients in the library.</p>
    </>
  );
}
