import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SwitchField } from "./SwitchField";

// The SharePoint site (and library) for client folders. Only SharePoint needs these; leave them blank to skip SharePoint.
export function SharePointSiteFields({ values, errors }: ConnectorFieldProps) {
  return (
    <fieldset className="fs">
      <legend>SharePoint</legend>
      <Field label="Site ID (optional)">
        <TextInput name="siteId" defaultValue={fieldText(values, "siteId")} placeholder="Blank means SharePoint is not used" />
        <FieldMessages name="siteId" messages={errors.siteId} />
      </Field>
      <Field label="Library ID (optional)">
        <TextInput name="driveId" defaultValue={fieldText(values, "driveId")} placeholder="Blank uses the site's default library" />
        <FieldMessages name="driveId" messages={errors.driveId} />
      </Field>
      <SwitchField name="sharePointEnabled" label="File signed copies to SharePoint" checked={values.sharePointEnabled === true} />
      <p className="foot-note">Off until you turn it on. Needs a site ID. With it on, staff can link company folders and pick files from SharePoint, and every completed envelope has its signed copies filed there. Client folders are created under Clients in the library.</p>
    </fieldset>
  );
}
