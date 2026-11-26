import { Card, ListRow } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";

// What the signer sees on the public page. The signing page has no account and no staff names.
export function SignerPreviewCard({ envelope }: { envelope: EnvelopeView }) {
  const access = envelope.recipients.some((recipient) => recipient.requiresAccessCode)
    ? "A one-time code is needed to sign."
    : "Open the link on any device. No account needed.";
  return (
    <Card title="What the signer sees" subtitle="Public signing page, no account">
      <ListRow
        title={"Oaktree Solutions has sent you " + envelope.title + " to review and sign."}
        subtitle={access}
      />
    </Card>
  );
}
