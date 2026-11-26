import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import { formNoticeText } from "@/server/forms/public/form-notice-text";

export interface PublicFormNoticeProps {
  code: FormNoticeCode;
}

// The sentence for a notice code. The page never shows text taken from the URL.
export function PublicFormNotice({ code }: PublicFormNoticeProps) {
  return <p className="foot-note" role="status">{formNoticeText(code)}</p>;
}
