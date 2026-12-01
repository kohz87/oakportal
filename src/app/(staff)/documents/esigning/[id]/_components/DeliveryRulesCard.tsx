import { Card, KeyValue, type KeyValuePair } from "@/components/ui";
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
    [
      "Reminders",
      envelope.reminderFrequencyDays
        ? "Every " + envelope.reminderFrequencyDays + " days" + (envelope.reminderMaxCount ? ", up to " + envelope.reminderMaxCount : "")
        : "Off",
    ],
    ["CC when done", copies.length > 0 ? copies.join(", ") : "No one"],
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
    <Card title="Delivery and rules" subtitle={envelope.status === "DRAFT" ? "Not sent yet. Change these in the wizard." : "Set when the envelope was sent"}>
      <KeyValue pairs={pairs} />
    </Card>
  );
}
