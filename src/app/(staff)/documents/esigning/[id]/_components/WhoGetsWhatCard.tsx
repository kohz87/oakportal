import { Card, KeyValue } from "@/components/ui";
import { DOWNLOAD_TTL_MS } from "@/server/esigning/public/build-download-url";
import type { EnvelopeView } from "../_lib/envelope-types";
import { completionRecipientLines } from "../_lib/completion-recipient-lines";

// What each person gets when everyone has signed, as this envelope is set. It states the rules; it never claims a mail was sent.
// mailOff: mail only reaches the local outbox now. Once completion mails are recorded, what they record decides instead.
export function WhoGetsWhatCard({ envelope, linksOn, mailOff = false }: { envelope: EnvelopeView; linksOn: boolean; mailOff?: boolean }) {
  const recorded = envelope.events.filter((event) => event.mail === "completion");
  const off = recorded.length > 0 ? recorded.some((event) => event.notEmailed) : mailOff;
  const rows = completionRecipientLines(envelope, linksOn, off);
  return (
    <Card title="Who gets what" subtitle="When everyone has signed, as this envelope is set">
      <KeyValue pairs={rows.map((row) => [row.name, row.text] as const)} />
      <p className="foot-note">
        {off
          ? "Email is not set up here, so no completion email is sent."
          : linksOn ? "Download links work for " + DOWNLOAD_TTL_MS / 86400000 + " days." : "No public address is set up, so emails carry no links."}
      </p>
      <p className="foot-note">The sender gets nothing automatically unless they are in this list.</p>
    </Card>
  );
}
