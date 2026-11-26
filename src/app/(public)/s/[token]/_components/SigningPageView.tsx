import type { LinkContext } from "../_lib/load-link-context";
import type { SigningNoticeCode } from "../_lib/signing-notice";
import { ConsentPanel } from "./ConsentPanel";
import { CodePanel } from "./CodePanel";
import { SignPanel } from "./SignPanel";
import { SignerHeader } from "./SignerHeader";
import { SigningNoticeBanner } from "./SigningNoticeBanner";
import { FinishedPanel } from "./FinishedPanel";

// Chooses the one panel the signer needs right now.
export function SigningPageView({ token, link, notice }: { token: string; link: LinkContext; notice: SigningNoticeCode | null }) {
  const { session } = link;
  return (
    <div className="phone-page">
      <SignerHeader companyName={session.envelope.companyName} title={session.envelope.title} signerName={session.recipient.name} />
      {notice ? <SigningNoticeBanner notice={notice} /> : null}
      {session.state === "consent" ? <ConsentPanel token={token} /> : null}
      {session.state === "code" ? <CodePanel token={token} email={session.recipient.email} /> : null}
      {session.state === "sign" ? <SignPanel token={token} session={session} /> : null}
      {session.state !== "consent" && session.state !== "code" && session.state !== "sign" ? (
        <FinishedPanel state={session.state} certificateId={session.envelope.certificateId} />
      ) : null}
    </div>
  );
}
