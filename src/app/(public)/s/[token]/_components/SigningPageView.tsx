import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import type { DraftAnswers } from "@/server/esigning/public/load-draft-answers";
import type { SignerFinish } from "@/server/esigning/public/load-signer-finish";
import type { SignerNextSteps } from "@/server/esigning/public/load-signer-next-steps";
import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import { consentText } from "@/server/esigning/public/consent-text";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PreviewFreeze } from "@/components/public/PreviewFreeze";
import type { LinkContext } from "../_lib/load-link-context";
import type { OthersNote } from "../_lib/signing-model";
import type { SigningNoticeCode } from "../_lib/signing-notice";
import { sessionLapsed } from "../_lib/session-lapsed";
import { needsCodeForFiles } from "../_lib/needs-code-for-files";
import { finishStamp } from "../_lib/finish-stamp";
import { AutoSignPanel, type AutoSignView } from "./AutoSignPanel";
import { ConsentPanel } from "./ConsentPanel";
import { CodePanel } from "./CodePanel";
import { SignPanel } from "./SignPanel";
import { SignerHeader } from "./SignerHeader";
import { SigningNoticeBanner } from "./SigningNoticeBanner";
import { FinishedPanel } from "./FinishedPanel";
import { FinishPoll } from "./FinishPoll";
import { FinishScreen } from "./FinishScreen";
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
  /** What to say of others on these documents: somebody may still fill in boxes, or what they filled in could not be read. */
  othersNote?: OthersNote | null;
  /** The signer's saved progress, on the signing screen only; null when it could not be read. */
  draft?: DraftAnswers | null;
  /** The finish screen of a signer who has signed; not given otherwise. */
  finish?: SignerFinish | null;
  /** A staff signer's saved pictures, for the signature dialog. */
  saved?: { signature?: string; initials?: string };
  /** The one-press confirm screen, shown instead of the consent or signing panel. */
  auto?: AutoSignView | null;
}

// Chooses the one panel the signer needs right now.
export function SigningPageView({ token, link, notice, problems = [], preview, next, senderName = null, others = [], othersNote = null, draft, finish = null, saved, auto = null }: SigningPageViewProps) {
  const { session } = link;
  const panels = auto ? (
    <AutoSignPanel token={token} {...auto} />
  ) : (
    <>
      {session.state === "consent" ? (
        <ConsentPanel token={token} documents={session.documents.map((doc) => doc.fileName)} consentText={consentText(session.documents.length)} />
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
          othersNote={othersNote}
          draft={draft}
          saved={saved}
        />
      ) : null}
    </>
  );
  // The signing screen has its own sticky header; every other step keeps the plain one.
  const signing = session.state === "sign" && !auto;
  // Said on every load of the code page after a lapse, except when another notice (a code sent, a wrong code) has the floor.
  const sessionEnded = sessionLapsed(session) && (notice === null || notice === "session");
  const finished = preview ? null : finish;
  // The phase that can still change while the signer waits, if any: it is polled, and can be checked by hand.
  const changing = finished && (finished.phase === "waiting" || finished.phase === "preparing" || finished.phase === "failed") ? finished.phase : null;
  // A code signer who comes back after signing must pass the code again before anything, the files included, is shown.
  const codeForFiles = !preview && needsCodeForFiles(session, link.accessVerified);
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
      {notice && !sessionEnded && !(finished && notice === "signed") && !(notice === "declined" && session.state === "declined-by-you") ? <SigningNoticeBanner notice={notice} /> : null}
      {session.state === "consent" || signing ? (
        <noscript>
          <p className="card">JavaScript is off. Signing needs JavaScript. Turn it on, then reload this page.</p>
        </noscript>
      ) : null}
      {preview ? <PreviewFreeze>{panels}</PreviewFreeze> : panels}
      {session.state !== "consent" && session.state !== "code" && session.state !== "sign" ? (
        <>
          {finished ? (
            <FinishScreen
              token={token}
              finish={finished}
              certificateId={session.envelope.certificateId}
              senderName={next?.senderName ?? null}
              copyByEmail={next?.copyByEmail ?? false}
            />
          ) : (
            <FinishedPanel
              {...next}
              state={session.state}
              signed={session.recipient.status === "SIGNED"}
              certificateId={session.envelope.certificateId}
              showCertificate={!session.recipient.requiresAccessCode || link.accessVerified}
            />
          )}
          {codeForFiles ? (
            // Files exist only once everyone has signed.
            <CodePanel
              token={token}
              email={session.recipient.email}
              title={session.state === "completed" ? "Get your files" : "See your progress"}
              intro={session.state === "completed" ? "Enter a new code to see your files." : "Enter a new code to see where this document stands."}
            />
          ) : null}
          {changing ? <FinishPoll token={token} stamp={finishStamp(session.state, finished)} phase={changing} /> : null}
          {(changing || session.state === "signed" || session.state === "waiting") && !preview ? (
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
