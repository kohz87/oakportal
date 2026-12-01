import { Card, DeferredControl, Field, TextArea, TextInput } from "@/components/ui";

// "Mailbox settings": the Microsoft Graph connector's mailboxes, look-back and unmatched-mail choice. They live in Setup with the other
// connectors, not on the staff Communication page. Mailbox ingestion is a deferred feature (DECISIONS.md), so the fields are switched
// off and the reason is written on the card, not only in a tooltip.
export function MailboxSettingsCard() {
  return (
    <Card title="Mailbox settings" subtitle="Microsoft Graph connector, for the Communication page">
      <p className="foot-note">
        These settings can&apos;t be saved yet: mailbox email matching needs the Microsoft Graph connector, which isn&apos;t available. Until then the Communication page
        shows only the calls, meetings and notes your team logs by hand.
      </p>
      <fieldset className="fs form-gap" disabled>
        <Field label="Mailboxes">
          <TextArea name="mailboxes" rows={3} placeholder="One mailbox per line, e.g. accounts@oaktree.example" />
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
