import { buttonClasses } from "@/components/ui/buttonClasses";
import type { ReceiptView } from "@/server/forms/public/receipt/receipt-view";

// The two actions on the confirmation page: the PDF download (a plain link; no download attribute, so a refusal shows its plain words instead of a failed download) and "Email me a copy" (a plain form post with the receipt token in a
// hidden field). Both work with script off. Nothing is shown when neither is on.
export function PublicFormReceiptActions({ publicId, receipt }: { publicId: string; receipt: ReceiptView }) {
  if (receipt.downloadHref === null && !receipt.canEmail) return null;
  return (
    <div className="pub-receipt-actions">
      {receipt.downloadHref !== null ? (
        <a className={buttonClasses({ variant: "primary" })} href={receipt.downloadHref}>
          Download my answers (PDF)
        </a>
      ) : null}
      {receipt.canEmail ? (
        <form method="post" action={"/f/" + encodeURIComponent(publicId) + "/email-copy"}>
          <input type="hidden" name="r" value={receipt.token} />
          <button type="submit" className={buttonClasses({})}>
            Email me a copy
          </button>
        </form>
      ) : null}
    </div>
  );
}
