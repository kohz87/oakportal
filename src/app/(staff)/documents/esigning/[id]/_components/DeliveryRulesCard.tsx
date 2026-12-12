import { Card, KeyValue, type KeyValuePair } from "@/components/ui";
import { completionState } from "@/server/esigning/completion-state";
import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import type { EnvelopeView } from "../_lib/envelope-types";
import { saveToText } from "../_lib/save-to-text";

// How and when the envelope goes out, what it reminds, and where the signed copies go.
export function DeliveryRulesCard({ envelope, filings, sharePointOn }: { envelope: EnvelopeView; filings: EnvelopeFilingRow[]; sharePointOn: boolean }) {
  const copies = envelope.recipients.filter((recipient) => recipient.type === "CC").map((recipient) => recipient.name);
  const files = completionState(envelope, new Date())?.kind;
  const filesPending = files === "preparing" || files === "failed";
  const schedule = envelope.reminderFrequencyDays
    ? "Every " + envelope.reminderFrequencyDays + " days" + (envelope.reminderMaxCount ? ", up to " + envelope.reminderMaxCount : "") +
      (envelope.expiryWarningDays && (envelope.expiryDays || envelope.expiresAt) ? ", and once " + envelope.expiryWarningDays + " days before expiry" : "")
    : null;
  const reminders = !schedule ? "Off: none are sent automatically" : envelope.deliveryMethod === "EMAIL" ? schedule : "None: links you share get no reminder emails";
  const pairs: KeyValuePair[] = [
    ["Delivery", envelope.deliveryMethod === "EMAIL" ? "Email" : "Links shared by staff"],
    [
      "Documents",
      <span key="docs">
        {envelope.documents.map((document) => (
          <a
            key={document.id}
            className="esg-block"
            href={"/documents/esigning/" + envelope.id + "/documents/" + document.id + "/file"}
            title={document.pageCount + (document.pageCount === 1 ? " page" : " pages")}
          >
            {document.fileName}
          </a>
        ))}
      </span>,
    ],
    ["Fields placed", String(envelope.fields.length)],
    ["Automatic reminders", reminders],
    ["CC when done", copies.length > 0 ? copies.join(", ") : "No one"],
    // From the filing rows, not from a stored choice: every completed envelope is filed while SharePoint is switched on.
    ["Save to", saveToText({ completed: envelope.status === "COMPLETED", filesPending, rows: filings, companyName: envelope.companyName, sharePointOn })],
  ];
  return (
    <Card title="Delivery and rules" subtitle={envelope.status === "DRAFT" ? "Not sent yet. Change these in the wizard." : "Set when the envelope was sent"}>
      <KeyValue pairs={pairs} />
    </Card>
  );
}
