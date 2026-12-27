import { Card, KeyValue, type KeyValuePair } from "@/components/ui";
import { completionState } from "@/server/esigning/completion-state";
import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { deliveryText } from "../_lib/delivery-text";
import type { EnvelopeView } from "../_lib/envelope-types";
import { expirySettingText } from "../_lib/expiry-setting-text";
import { saveToText } from "../_lib/save-to-text";
import { signingOrderLabel } from "../_lib/signing-order-label";

// How the envelope goes out: by what, in what order, how long the links last, and where the signed copies go.
export function DeliveryRulesCard({ envelope, sendsBy, filings, sharePointOn, clientsFolder }: { envelope: EnvelopeView; sendsBy: string; filings: EnvelopeFilingRow[]; sharePointOn: boolean; clientsFolder?: string }) {
  const files = completionState(envelope, new Date())?.kind;
  const filesPending = files === "preparing" || files === "failed";
  const pairs: KeyValuePair[] = [
    ["Delivery", deliveryText(envelope, sendsBy)],
    ["Signing order", signingOrderLabel(envelope.signingOrder)],
    ["Expiry setting", expirySettingText(envelope)],
    ["Fields placed", String(envelope.fields.length)],
    // From the filing rows, not from a stored choice: every completed envelope is filed while SharePoint is switched on.
    ["Save to", saveToText({ completed: envelope.status === "COMPLETED", filesPending, rows: filings, companyName: envelope.companyName, sharePointOn, clientsFolder })],
  ];
  return (
    <Card title="Delivery and rules" subtitle="How this envelope was set up">
      <KeyValue pairs={pairs} />
    </Card>
  );
}
