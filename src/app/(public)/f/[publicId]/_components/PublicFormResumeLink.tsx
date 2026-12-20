import { Card } from "@/components/ui";
import { PublicFormCopyButton } from "./PublicFormCopyButton";
import { PublicFormEmailLinkForm } from "./PublicFormEmailLinkForm";

export interface PublicFormResumeLinkProps {
  url: string;
  /** The day the link stops working, day-first (for example "15 Jan 2027"). */
  expiresText: string | null;
  /** The page's post address for "Email me this link". */
  emailAction: string;
  /** The saved draft's token, posted back with the email request. */
  draftToken: string;
  /** The key of the page the person is on, posted back so the page comes back at the same place. */
  pageKey?: string | null;
}

// The link to come back to a saved draft: in a read-only box (works without script), a Copy button that script adds, the
// real expiry date and a plain form to email the link to oneself. Shown straight after saving; this card sits outside the
// answers form, so its own form is never nested in it.
export function PublicFormResumeLink({ url, expiresText, emailAction, draftToken, pageKey = null }: PublicFormResumeLinkProps) {
  const inputId = "pub-resume-link";
  return (
    <Card title="Your link to come back" className="pub-resume">
      <div className="pub-resume-row">
        <input id={inputId} className="input mono" type="text" readOnly value={url} aria-label="Your link to come back" />
        <PublicFormCopyButton text={url} inputId={inputId} />
      </div>
      <p className="foot-note">
        Keep this link private. {expiresText ? "Your answers are kept until " + expiresText + "." : "Your answers are kept for a limited time."}
      </p>
      <PublicFormEmailLinkForm action={emailAction} draftToken={draftToken} pageKey={pageKey} />
    </Card>
  );
}
