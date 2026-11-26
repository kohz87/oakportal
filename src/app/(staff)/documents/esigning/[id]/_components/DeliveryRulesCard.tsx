import { Card, KeyValue, type KeyValuePair } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { EnvelopeView } from "../_lib/envelope-types";

// How and when the envelope goes out, what it reminds, and where the signed copies go.
export function DeliveryRulesCard({ envelope }: { envelope: EnvelopeView }) {
  const copies = envelope.recipients.filter((recipient) => recipient.type === "CC").map((recipient) => recipient.name);
  const pairs: KeyValuePair[] = [
    ["Delivery", envelope.deliveryMethod === "EMAIL" ? "Email" : "Links shared by staff"],
    [
      "Documents",
      <span key="docs">
        {envelope.documents.map((document) => (
          <span key={document.id} className="esg-block">
            {document.fileName}
          </span>
        ))}
      </span>,
    ],
    ["Fields placed", String(envelope.fields.length)],
    [
      "Reminders",
      envelope.reminderFrequencyDays
        ? "Every " + envelope.reminderFrequencyDays + " days" + (envelope.reminderMaxCount ? ", up to " + envelope.reminderMaxCount : "")
        : "Off",
    ],
    ["CC when done", copies.length > 0 ? copies.join(", ") : "No one"],
    ["Expires", envelope.expiresAt ? formatDate(envelope.expiresAt) : "No expiry"],
    [
      "Save to",
      envelope.saveToSharePoint
        ? envelope.companyName
          ? "Clients › " + envelope.companyName + " › Signed documents"
          : "Ad hoc signing"
        : "Not saved to SharePoint",
    ],
  ];
  return (
    <Card title="Delivery and rules" subtitle="Set when the envelope was sent">
      <KeyValue pairs={pairs} />
    </Card>
  );
}
