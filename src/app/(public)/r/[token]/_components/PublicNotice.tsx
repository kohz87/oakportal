import { AuthNotice } from "@/components/auth/AuthNotice";
import type { PublicNoticeCode } from "@/server/requests/public/public-notice-code";
import { publicNoticeText } from "@/server/requests/public/public-notice-text";

export interface PublicNoticeProps {
  code: PublicNoticeCode;
}

// The sentence for a notice code, shown after an upload: green for a received file, red for anything that went wrong.
export function PublicNotice({ code }: PublicNoticeProps) {
  return <AuthNotice tone={code === "uploaded" ? "ok" : "bad"} title={publicNoticeText(code)} />;
}
