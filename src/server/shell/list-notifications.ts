import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { declinedEnvelopeNotices } from "./declined-envelope-notices";
import { NOTIFICATION_CAP } from "./notification-cap";
import { overdueDeadlineNotices } from "./overdue-deadline-notices";
import { pendingApprovalNotices } from "./pending-approval-notices";
import { updateNotices } from "./update-notices";

// The bell: intake items waiting, filings overdue, then declined envelopes, then a newer Oakportal release, at most ten in all.
// A source that fails (for example without permission) is left out; the bell never breaks the page.
export async function listNotifications(ctx: Ctx): Promise<NotificationItem[]> {
  const results = await Promise.allSettled([pendingApprovalNotices(ctx), overdueDeadlineNotices(ctx), declinedEnvelopeNotices(ctx), updateNotices(ctx)]);
  const items = results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  return items.slice(0, NOTIFICATION_CAP);
}
