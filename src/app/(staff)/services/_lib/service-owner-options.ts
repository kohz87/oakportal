import type { SelectOption } from "@/components/ui";
import type { WorkspaceMember } from "@/lib/workspace/list-workspace-members";

// The Owner choices on Edit service and the Assign client owner dialog: "No owner" (the word the warning uses) then every workspace member. The signed-in person is marked "(you)".
export function serviceOwnerOptions(members: readonly WorkspaceMember[], currentUserId: string | null): SelectOption[] {
  return [
    { value: "", label: "No owner" },
    ...members.map((member) => ({ value: member.id, label: member.id === currentUserId ? member.name + " (you)" : member.name })),
  ];
}
