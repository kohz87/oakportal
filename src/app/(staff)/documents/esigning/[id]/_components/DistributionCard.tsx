import { Card, DataTable } from "@/components/ui";
import { completionMailOutcomes } from "../_lib/completion-mail-outcomes";
import { sentCompletedText } from "../_lib/sent-completed-text";
import { completionMailPending } from "../_lib/completion-mail-pending";
import type { EnvelopeView } from "../_lib/envelope-types";
import { CompletionPoll } from "./CompletionPoll";

interface DistributionRow {
  setting: string;
  display: string;
}

// What became of the completion emails and download links of a completed envelope, from the recorded trail: who was sent the
// completed documents, and who may not have had them. Shown only on completed envelopes.
export function DistributionCard({ envelope }: { envelope: EnvelopeView }) {
  const outcomes = completionMailOutcomes(envelope);
  const pending = completionMailPending(envelope, new Date());
  const rows: DistributionRow[] = [
    { setting: "Sent completed documents", display: sentCompletedText(outcomes, pending) },
  ];
  if (outcomes.failed.length > 0) rows.push({ setting: "Could not be sent", display: outcomes.failed.join(", ") });
  if (outcomes.maybeSent.length > 0) rows.push({ setting: "May not have arrived", display: outcomes.maybeSent.join(", ") });
  if (outcomes.notEmailed.length > 0) rows.push({ setting: "Not sent: email is not set up here", display: outcomes.notEmailed.join(", ") });
  if (outcomes.senderNotes.length > 0) rows.push({ setting: "Sender's copy", display: outcomes.senderNotes.join(" ") });
  if (outcomes.noLinks) {
    rows.push({ setting: "Download links", display: "None could be made: no public address is set up. Send the files another way." });
  }
  return (
    <Card title="Completed documents & distribution">
      <DataTable<DistributionRow>
        columns={[
          { key: "setting", label: "Setting" },
          { key: "display", label: "Display" },
        ]}
        rows={rows}
        rowKey={(row) => row.setting}
      />
      {pending ? <CompletionPoll waitingFor="mail" /> : null}
    </Card>
  );
}
