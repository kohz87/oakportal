import { Card, DeferredControl, Field, TextArea, TextInput } from "@/components/ui";

// "Mailbox settings" (mockup): the Microsoft Graph connector's mailboxes, look-back and unmatched-mail choice. Mailbox
// ingestion is a deferred feature (DECISIONS.md), so the fields are shown disabled with the deferred control.
export function MailboxSettingsCard() {
  return (
    <Card title="Mailbox settings" subtitle="Microsoft Graph connector">
      <fieldset className="fs form-gap" disabled>
        <Field label="Mailboxes">
          <TextArea name="mailboxes" rows={3} placeholder="One mailbox per line, for example accounts@oaktree.example" />
        </Field>
        <Field label="Look back (days)">
          <TextInput type="number" name="lookback" defaultValue={30} />
        </Field>
        <label className="tgl">
          <input type="checkbox" name="keepUnmatched" />
          <span>Also keep emails that match no company</span>
        </label>
      </fieldset>
      <div className="acts">
        <DeferredControl label="Save settings" variant="primary" connector="Microsoft Graph" />
      </div>
    </Card>
  );
}
