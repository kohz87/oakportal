import { AuthNotice } from "@/components/auth/AuthNotice";
import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import { formNoticeText } from "@/server/forms/public/form-notice-text";

export interface PublicFormNoticeProps {
  code: FormNoticeCode;
}

const GOOD: readonly FormNoticeCode[] = ["saved", "uploaded", "resumed", "removed", "entries", "copy-sent", "name-checked"];

// The sentence for a notice code: green when it went well (a name that was checked too: the result beside it has its own colour), red when something needs another try. The page never shows text taken from the URL.
export function PublicFormNotice({ code }: PublicFormNoticeProps) {
  return <AuthNotice tone={GOOD.includes(code) ? "ok" : "bad"} title={formNoticeText(code)} />;
}
