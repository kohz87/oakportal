import { AuthCard } from "@/components/auth/AuthCard";
import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import type { ReceiptView } from "@/server/forms/public/receipt/receipt-view";
import type { PublicFormFrame } from "../_lib/form-page-state";
import { ClearNameChecks } from "./ClearNameChecks";
import { publicFormBrandOf } from "./public-form-brand-of";
import { PublicFormNotice } from "./PublicFormNotice";
import { PublicFormReceiptActions } from "./PublicFormReceiptActions";

export interface PublicFormThanksProps {
  publicId: string;
  /** The form's logo and footer choice; the Oakportal mark when missing. */
  frame?: PublicFormFrame;
  heading: string;
  message: string;
  receipt: ReceiptView | null;
  notice: FormNoticeCode | null;
  /** The link had a receipt that has run out. */
  expired: boolean;
}

// Shown once a response is submitted: the form's own words, the reference, and two plain actions (download the answers, email a copy). A reload
// of this page shows it again and does not submit anything. With no valid receipt only the words show.
export function PublicFormThanks({ publicId, frame, heading, message, receipt, notice, expired }: PublicFormThanksProps) {
  return (
    <AuthCard title={heading} subtitle={message} brand={publicFormBrandOf(frame, publicId)}>
      <ClearNameChecks publicId={publicId} />
      {notice ? <PublicFormNotice code={notice} /> : null}
      {receipt ? (
        <>
          <p className="pub-reference">
            Your reference: <b>{receipt.reference}</b>
          </p>
          <PublicFormReceiptActions publicId={publicId} receipt={receipt} />
        </>
      ) : expired ? (
        <p className="foot-note">The download link has expired.</p>
      ) : null}
    </AuthCard>
  );
}
