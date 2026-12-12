import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import type { SignerNextSteps } from "@/server/esigning/public/load-signer-next-steps";
import { PreviewFreeze } from "@/components/public/PreviewFreeze";
import type { LinkContext } from "../_lib/load-link-context";
import type { SigningNoticeCode } from "../_lib/signing-notice";
import { ConsentPanel } from "./ConsentPanel";
import { CodePanel } from "./CodePanel";
import { SignPanel } from "./SignPanel";
import { SignerHeader } from "./SignerHeader";
import { SigningNoticeBanner } from "./SigningNoticeBanner";
import { FinishedPanel } from "./FinishedPanel";
import { ClearSavedAnswers } from "./ClearSavedAnswers";

export interface SigningPageViewProps {
  token: string;
  link: LinkContext;
  notice: SigningNoticeCode | null;
  /** Fields a refused sign attempt named. */
  problems?: FieldProblem[];
  /** Staff preview: the controls are switched off and the PDFs come from the staff file route. */
  preview?: { envelopeId: string };
  /** What the finished page may promise; nothing when not given. */
  next?: SignerNextSteps;
}

// Chooses the one panel the signer needs right now.
export function SigningPageView({ token, link, notice, problems = [], preview, next }: SigningPageViewProps) {
  const { session } = link;
  const panels = (
    <>
      {session.state === "consent" ? <ConsentPanel token={token} /> : null}
      {session.state === "code" ? <CodePanel token={token} email={session.recipient.email} /> : null}
      {session.state === "sign" ? <SignPanel token={token} session={session} previewEnvelopeId={preview?.envelopeId} problems={problems} /> : null}
    </>
  );
  return (
    <div className="phone-page">
      <SignerHeader
        companyName={session.envelope.companyName}
        title={session.envelope.title}
        signerName={session.recipient.name}
        neutral={session.recipient.requiresAccessCode && !link.accessVerified}
        asksCode={session.state === "code"}
      />
      {notice && !(notice === "declined" && session.state === "declined-by-you") ? <SigningNoticeBanner notice={notice} /> : null}
      {preview ? <PreviewFreeze>{panels}</PreviewFreeze> : panels}
      {session.state !== "consent" && session.state !== "code" && session.state !== "sign" ? (
        <>
          <FinishedPanel
            {...next}
            state={session.state}
            signed={session.recipient.status === "SIGNED"}
            certificateId={session.envelope.certificateId}
            showCertificate={!session.recipient.requiresAccessCode || link.accessVerified}
          />
          <ClearSavedAnswers token={token} />
        </>
      ) : null}
    </div>
  );
}
