import { Card, KeyValue } from "@/components/ui";
import { DOWNLOAD_TTL_MS } from "@/server/esigning/public/build-download-url";
import { completionMailPending } from "../_lib/completion-mail-pending";
import type { EnvelopeView } from "../_lib/envelope-types";
import { completionRecipientLines } from "../_lib/completion-recipient-lines";

// What each person gets when everyone has signed, as this envelope is set. It states the rules; it never claims a mail was sent.
// mailOff: mail only reaches the local outbox now. Once completion mails are recorded, what they record decides instead.
export function WhoGetsWhatCard({ envelope, linksOn, mailOff = false }: { envelope: EnvelopeView; linksOn: boolean; mailOff?: boolean }) {
  const recorded = envelope.events.filter((event) => event.mail === "completion");
  const off = recorded.length > 0 ? recorded.some((event) => event.notEmailed) : mailOff;
  const rows = completionRecipientLines(envelope, off);
  // A finished envelope is only said to have attached anything when its completion emails are recorded and it has a
  // signed file that carries the certificate: an imported one may have the file but was never mailed from here, and an
  // older one was mailed another way.
  const done = envelope.status === "COMPLETED";
  const olderFiles =
    done && envelope.pdfGenerationStatus === "COMPLETED" && !envelope.artifacts.some((artifact) => artifact.kind === "DOCUMENT_WITH_CERTIFICATE");
  if (olderFiles || (done && recorded.length === 0)) {
    // Just completed, the mails are still going out and nothing is recorded yet.
    const note =
      recorded.length > 0
        ? "The completion emails for this envelope are listed in the history."
        : completionMailPending(envelope, new Date())
          ? "The completion emails are being sent. The history lists each one."
          : "No completion emails are recorded for this envelope.";
    return (
      <Card title="Who gets what">
        <p className="foot-note">{note}</p>
      </Card>
    );
  }
  return (
    <Card title="Who gets what" subtitle="When everyone has signed, as this envelope is set">
      <KeyValue pairs={rows.map((row) => [row.name, row.text] as const)} />
      <p className="foot-note">
        {off
          ? "Email is not set up here, so no completion email is sent."
          : linksOn
            ? "Files too large to attach are sent as download links that work for " + DOWNLOAD_TTL_MS / 86400000 + " days."
            : "No public address is set up, so files too large to attach cannot be linked."}
      </p>
      {/* Once finished, the history says what happened to the sender's copy; who sent it may since have left. */}
      {off || done ? null : (
        <p className="foot-note">
          {envelope.sender === null ? "The sender has no usable email address, so gets no copy of their own." : "The sender always gets every signed document."}
        </p>
      )}
    </Card>
  );
}
