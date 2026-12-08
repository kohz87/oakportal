import type { PillTone } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import type { MemberStatus } from "@/server/admin-identity/derive-member-status";
import type { WorkspaceUserRow } from "@/server/admin-identity/list-workspace-users";

export type MemberRow = {
  userId: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  status: MemberStatus;
  statusLabel: string;
  statusTone: PillTone;
  lastLabel: string;
  // Access is workspace-wide today (no per-person company limit exists), so this reads "All companies".
  companiesLabel: string;
  isSelf: boolean;
  microsoftLinked: boolean;
};

export const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  ACTIVE: "Active",
  INVITED: "Invited",
  SUSPENDED: "Suspended",
};

const STATUS_TONE: Record<MemberStatus, PillTone> = {
  ACTIVE: "green",
  INVITED: "amber",
  SUSPENDED: "grey",
};

// The screen's view of each person: labels and tones are worked out here, not in the table.
export function toMemberRows(users: readonly WorkspaceUserRow[], selfId: string | null): MemberRow[] {
  return users.map((user) => ({
    userId: user.userId,
    name: user.name,
    email: user.email,
    roleId: user.roleId,
    roleName: user.roleName,
    status: user.status,
    statusLabel: MEMBER_STATUS_LABEL[user.status],
    statusTone: STATUS_TONE[user.status],
    lastLabel: user.lastLoginAt ? formatRelativeDate(user.lastLoginAt) : "Never",
    companiesLabel: "All companies",
    isSelf: user.userId === selfId,
    microsoftLinked: user.microsoftLinked,
  }));
}
