import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SwitchField } from "./SwitchField";

// The one shared mailbox that sends the firm's email and is read into Communication.
export function SharedMailboxFields({ values, errors }: ConnectorFieldProps) {
  return (
    <fieldset className="fs">
      <legend>Shared mailbox</legend>
      <Field label="Mailbox address">
        <TextInput name="mailbox" type="email" defaultValue={fieldText(values, "mailbox")} placeholder="office@firm.example" maxLength={254} />
        <FieldMessages name="mailbox" messages={errors.mailbox} />
      </Field>
      <SwitchField name="sendMail" label="Send email from this mailbox" checked={values.sendMail === true} />
      <SwitchField name="syncMail" label="Read the mailbox into Communication" checked={values.syncMail === true} />
      <Field label="Look back (days)">
        <TextInput name="lookbackDays" type="number" inputMode="numeric" min={1} max={365} defaultValue={fieldText(values, "lookbackDays") || "30"} />
        <FieldMessages name="lookbackDays" messages={errors.lookbackDays} />
      </Field>
      <p className="foot-note">
        Only the subject, people, time and an Outlook link of emails to or from a known contact or company address are kept. No bodies, no attachments.
      </p>
    </fieldset>
  );
}
