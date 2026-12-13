import type { WorkspaceMember } from "@/lib/workspace/list-workspace-members";

// The sender as someone a completion copy can be mailed to; null when they are not an active member or have no address.
export function senderPersonOf(member: WorkspaceMember | null | undefined): { name: string; email: string } | null {
  return member && member.email.trim() ? { name: member.name.trim(), email: member.email } : null;
}
