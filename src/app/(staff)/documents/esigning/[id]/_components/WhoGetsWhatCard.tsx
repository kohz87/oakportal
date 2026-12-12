import { Card, KeyValue } from "@/components/ui";
import { DOWNLOAD_TTL_MS } from "@/server/esigning/public/build-download-url";
import type { EnvelopeView } from "../_lib/envelope-types";
import { completionRecipientLines } from "../_lib/completion-recipient-lines";

// What each person gets when everyone has signed, as this envelope is set. It states the rules; it never claims a mail was sent.
export function WhoGetsWhatCard({ envelope, linksOn }: { envelope: EnvelopeView; linksOn: boolean }) {
  const rows = completionRecipientLines(envelope, linksOn);
  return (
    <Card title="Who gets what" subtitle="When everyone has signed, as this envelope is set">
      <KeyValue pairs={rows.map((row) => [row.name, row.text] as const)} />
      <p className="foot-note">
        {linksOn ? "Download links work for " + DOWNLOAD_TTL_MS / 86400000 + " days." : "No public address is set up, so emails carry no links."}
      </p>
      <p className="foot-note">The sender gets nothing automatically unless they are in this list.</p>
    </Card>
  );
}
