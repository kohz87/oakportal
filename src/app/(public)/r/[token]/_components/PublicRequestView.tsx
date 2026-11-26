import { AuthCard } from "@/components/auth/AuthCard";
import { PreviewFreeze } from "@/components/public/PreviewFreeze";
import { ProgressBar } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { PublicNoticeCode } from "@/server/requests/public/public-notice-code";
import type { PublicRequestView as View } from "@/server/requests/public/public-request-view";
import { PublicNotice } from "./PublicNotice";
import { PublicRequestItemCard } from "./PublicRequestItemCard";

export interface PublicRequestViewProps {
  token: string;
  view: View;
  notice: PublicNoticeCode | null;
  /** Staff preview: the upload forms are switched off and there is no token. */
  preview?: boolean;
}

// The checklist a client sees: what is still needed, then one card per item with an upload form on each open item.
export function PublicRequestView({ token, view, notice, preview = false }: PublicRequestViewProps) {
  const percent = view.totalCount === 0 ? 0 : Math.round((view.receivedCount / view.totalCount) * 100);
  const outstanding = view.totalCount - view.receivedCount;
  const items = view.items.map((item) => <PublicRequestItemCard key={item.id} token={token} item={item} />);
  return (
    <AuthCard title={"Documents for " + view.companyName} subtitle={outstanding + " of " + view.totalCount + " still needed"}>
      {notice ? <PublicNotice code={notice} /> : null}
      {view.message ? <p className="foot-note">{view.message}</p> : null}
      <ProgressBar value={percent} label="Documents received" />
      {preview ? <PreviewFreeze>{items}</PreviewFreeze> : items}
      {view.dueDate ? <p className="foot-note">Please send by {formatDate(view.dueDate)}.</p> : null}
    </AuthCard>
  );
}
