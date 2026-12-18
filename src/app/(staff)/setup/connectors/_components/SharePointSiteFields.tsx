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
      <Field label="Clients folder">
        <TextInput name="clientsFolder" defaultValue={fieldText(values, "clientsFolder")} placeholder="Clients" />
        <FieldMessages name="clientsFolder" messages={errors.clientsFolder} />
      </Field>
      <SwitchField name="sharePointEnabled" label="File to SharePoint (signed copies and finalised documents)" checked={values.sharePointEnabled === true} />
      <p className="foot-note">Off until you turn it on. Needs a site ID. With it on, staff can link company folders and pick files from SharePoint, every completed envelope has its signed copies filed there, and finalised documents are filed in the company&apos;s folder. Client folders are kept under the clients folder of the library. Write it as a path, with / between folders; blank means Clients.</p>
    </fieldset>
  );
}
