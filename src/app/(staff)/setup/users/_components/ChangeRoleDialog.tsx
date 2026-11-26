"use client";

import { Dialog, type SelectOption } from "@/components/ui";
import type { MemberRow } from "../_lib/to-member-rows";
import { ChangeRoleForm } from "./ChangeRoleForm";

export interface ChangeRoleDialogProps {
  member: MemberRow;
  roles: readonly SelectOption[];
  onClose: () => void;
}

export function ChangeRoleDialog({ member, roles, onClose }: ChangeRoleDialogProps) {
  return (
    <Dialog open onClose={onClose} label={"Change role for " + member.name}>
      <h2>Change role</h2>
      <p className="foot-note">{member.name} · {member.email}</p>
      <ChangeRoleForm member={member} roles={roles} onDone={onClose} />
    </Dialog>
  );
}
