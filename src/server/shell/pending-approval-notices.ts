import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// One line ("N items in the intake inbox") when intake items wait for approval and this person may approve them. Intake items have no single
// assignee, so "assigned to me" means "I hold the approve permission".
export async function pendingApprovalNotices(ctx: Ctx): Promise<NotificationItem[]> {
  if (!(await hasPermission(ctx, "intake", "approve"))) return [];
  const count = await getScopedDb(ctx).proposal.count({ where: { status: "PENDING" } });
  if (count === 0) return [];
  return [
    {
      id: "approvals",
      title: count + (count === 1 ? " item" : " items") + " in the intake inbox",
      detail: "Forms, BizFile, email and agents",
      href: "/documents/intake",
    },
  ];
}
