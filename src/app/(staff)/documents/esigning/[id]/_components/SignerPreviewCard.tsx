import { ButtonLink, Card } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";

// What the signer sees on the public page, with a preview button. The signing page has no account and no staff names.
export function SignerPreviewCard({ envelope, firmName }: { envelope: EnvelopeView; firmName: string }) {
  const needsCode = envelope.recipients.some((recipient) => recipient.requiresAccessCode);
  const access = needsCode ? "Email link with a one-time code" : "Open the link on any device. No account needed.";
  const canPreview = envelope.recipients.some((recipient) => recipient.type === "SIGNER");
  return (
    <Card title="What the signer sees" subtitle="Public signing page, no account">
      <div className="li esg-preview">
        <span>
          {firmName} has sent you <b>{envelope.title}</b> to review and sign.
        </span>
        <span className="esg-preview-access">{access}</span>
        {envelope.deliveryMethod === "EMAIL" && envelope.message ? (
          <span>
            <b>Your message in the invitation email</b>
            <span className="esg-block esg-pre">{envelope.message}</span>
          </span>
        ) : null}
        {canPreview ? (
          <ButtonLink href={"/preview/envelope/" + envelope.id} size="sm">
            Preview on a phone
          </ButtonLink>
        ) : null}
      </div>
    </Card>
  );
}
