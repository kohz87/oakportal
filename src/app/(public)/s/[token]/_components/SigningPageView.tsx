import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import type { SignerNextSteps } from "@/server/esigning/public/load-signer-next-steps";
import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import { CONSENT_TEXT } from "@/server/esigning/public/consent-text";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PreviewFreeze } from "@/components/public/PreviewFreeze";
import type { LinkContext } from "../_lib/load-link-context";
import type { SigningNoticeCode } from "../_lib/signing-notice";
import { sessionLapsed } from "../_lib/session-lapsed";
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
  /** Who sent the envelope, for the signing screen's header. */
  senderName?: string | null;
  /** What other signers have already put on this signer's documents. */
  others?: OtherSignatureRow[];
}

// Chooses the one panel the signer needs right now.
export function SigningPageView({ token, link, notice, problems = [], preview, next, senderName = null, others = [] }: SigningPageViewProps) {
  const { session } = link;
  const panels = (
    <>
      {session.state === "consent" ? (
        <ConsentPanel token={token} documents={session.documents.map((doc) => doc.fileName)} consentText={CONSENT_TEXT} />
      ) : null}
      {session.state === "code" ? <CodePanel token={token} email={session.recipient.email} /> : null}
      {session.state === "sign" ? (
        <SignPanel
          token={token}
          session={session}
          previewEnvelopeId={preview?.envelopeId}
          problems={problems}
          senderName={senderName ?? next?.senderName}
          others={others}
        />
      ) : null}
    </>
  );
  // The signing screen has its own sticky header; every other step keeps the plain one.
  const signing = session.state === "sign";
  // Said on every load of the code page after a lapse, except when another notice (a code sent, a wrong code) has the floor.
  const sessionEnded = sessionLapsed(session) && (notice === null || notice === "session");
  return (
    <div className={signing ? "phone-page sgn-wide" : "phone-page"}>
      {signing ? null : (
        <SignerHeader
          companyName={session.envelope.companyName}
          title={session.envelope.title}
          signerName={session.recipient.name}
          neutral={session.recipient.requiresAccessCode && !link.accessVerified}
          asksCode={session.state === "code"}
        />
      )}
      {sessionEnded ? <AuthNotice tone="bad" title="Your session ended" text="Get a new code below to carry on. Answers you gave in this tab are kept." /> : null}
      {notice && !sessionEnded && !(notice === "declined" && session.state === "declined-by-you") ? <SigningNoticeBanner notice={notice} /> : null}
      {session.state === "consent" || signing ? (
        <noscript>
          <p className="card">JavaScript is off. Signing needs JavaScript. Turn it on, then reload this page.</p>
        </noscript>
      ) : null}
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
          {(session.state === "signed" || session.state === "waiting") && !preview ? (
            <div className="acts sgn-again">
              <a className="btn" href={"/s/" + encodeURIComponent(token)}>
                Check again
              </a>
            </div>
          ) : null}
          <ClearSavedAnswers token={token} />
        </>
      ) : null}
    </div>
  );
}
