import { SIGNING_NOTICE_TEXT, type SigningNoticeCode } from "../_lib/signing-notice";
import { AuthNotice } from "@/components/auth/AuthNotice";

export function SigningNoticeBanner({ notice }: { notice: SigningNoticeCode }) {
  const bad = notice !== "code-sent" && notice !== "code-ok" && notice !== "signed" && notice !== "saved-applied" && notice !== "read-first";
  return <AuthNotice tone={bad ? "bad" : "ok"} title={SIGNING_NOTICE_TEXT[notice]} text="" />;
}
