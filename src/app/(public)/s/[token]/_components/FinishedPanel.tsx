import type { SigningPageState } from "@/server/esigning/public/signing-page-state";
import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";
import { ButtonLink } from "@/components/ui/ButtonLink";

const TEXT: Partial<Record<SigningPageState, [string, string]>> = {
  signed: ["You have signed", "We will email a copy when everyone has signed."],
  waiting: ["It is not your turn yet", "We will email your link when it is your turn."],
  completed: ["All signatures are in", "This document is complete."],
  "declined-by-you": ["You declined to sign", "The sender has been told."],
  declined: ["This document was declined", "The sender has been told."],
  voided: ["This document was cancelled", "Ask the sender if you still need to sign."],
  expired: ["This link has expired", "Ask the sender for a new link."],
};

export function FinishedPanel({ state, certificateId, showCertificate = true }: { state: SigningPageState; certificateId: string; showCertificate?: boolean }) {
  const [title, text] = TEXT[state] ?? [DEAD_LINK_TITLE, DEAD_LINK_TEXT];
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="auth-sub">{text}</p>
      {state === "completed" && showCertificate ? (
        <ButtonLink href={"/verify/" + encodeURIComponent(certificateId)} variant="default">Check the certificate</ButtonLink>
      ) : null}
    </section>
  );
}
