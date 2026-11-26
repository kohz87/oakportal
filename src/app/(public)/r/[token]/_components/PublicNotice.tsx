import type { PublicNoticeCode } from "@/server/requests/public/public-notice-code";
import { publicNoticeText } from "@/server/requests/public/public-notice-text";

export interface PublicNoticeProps {
  code: PublicNoticeCode;
}

// The sentence for a notice code, shown after an upload.
export function PublicNotice({ code }: PublicNoticeProps) {
  return <p className="foot-note" role="status">{publicNoticeText(code)}</p>;
}
