import { Card, KeyValue, type KeyValuePair } from "@/components/ui";
import { completionMailOutcomes } from "../_lib/completion-mail-outcomes";
import { sentCompletedText } from "../_lib/sent-completed-text";
import { completionMailPending } from "../_lib/completion-mail-pending";
import type { EnvelopeView } from "../_lib/envelope-types";
import { CompletionPoll } from "./CompletionPoll";

// What became of the completion emails and download links of a completed envelope, from the recorded trail: who was sent the
// completed documents, and who may not have had them. Shown only on completed envelopes.
export function DistributionCard({ envelope }: { envelope: EnvelopeView }) {
  const outcomes = completionMailOutcomes(envelope);
  const pending = completionMailPending(envelope, new Date());
  const pairs: KeyValuePair[] = [];
  // Nothing was sent, none is on its way and a row below says who and why: that row says it once.
  const explained = outcomes.failed.length + outcomes.maybeSent.length + outcomes.notEmailed.length > 0;
  if (outcomes.sent.length > 0 || pending || !explained) pairs.push(["Sent completed documents", sentCompletedText(outcomes, pending)]);
  if (outcomes.failed.length > 0) pairs.push(["Could not be sent", outcomes.failed.join(", ")]);
  if (outcomes.maybeSent.length > 0) pairs.push(["May not have arrived", outcomes.maybeSent.join(", ")]);
  if (outcomes.notEmailed.length > 0) pairs.push(["Not sent", "Email is not set up here: " + outcomes.notEmailed.join(", ")]);
  if (outcomes.senderNotes.length > 0) pairs.push(["Sender's copy", outcomes.senderNotes.join(" ")]);
  if (outcomes.noLinks) pairs.push(["Download links", "None could be made: no public address is set up. Send the files another way."]);
  return (
    <Card title="Completed documents & distribution">
      <KeyValue pairs={pairs} />
      {pending ? <CompletionPoll waitingFor="mail" /> : null}
    </Card>
  );
}
