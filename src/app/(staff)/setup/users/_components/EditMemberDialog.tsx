"use client";

import { Button, Dialog, type SelectOption } from "@/components/ui";
import { FormActionButton } from "../../../_shared/FormActionButton";
import type { MemberRow } from "../_lib/to-member-rows";
import { setMemberActiveAction } from "../actions/set-member-active-action";
import { ChangeRoleForm } from "./ChangeRoleForm";

export interface EditMemberDialogProps {
  member: MemberRow;
  roles: readonly SelectOption[];
  canUpdate: boolean;
  canRemove: boolean;
  onClose: () => void;
  onRemove: () => void;
}

// The Edit user dialog: the role, suspend or reactivate, and remove. Nobody suspends or removes their own account
// here; the server refuses it too.
export function EditMemberDialog({ member, roles, canUpdate, canRemove, onClose, onRemove }: EditMemberDialogProps) {
  const suspended = member.status === "SUSPENDED";
  return (
    <Dialog open onClose={onClose} label={"Edit " + member.name}>
      <h2>Edit user</h2>
      <p className="foot-note">{member.name} · {member.email} · Status: {member.statusLabel}</p>
      {canUpdate && roles.length > 0 ? <ChangeRoleForm member={member} roles={roles} onDone={onClose} /> : null}
      <div className="acts">
        {canUpdate && !member.isSelf ? (
          <FormActionButton
            label={suspended ? "Reactivate" : "Suspend"}
            action={setMemberActiveAction}
            fields={{ userId: member.userId, active: suspended ? "true" : "false" }}
          />
        ) : null}
        {canRemove && !member.isSelf ? <Button variant="danger" onClick={onRemove}>Remove</Button> : null}
        <Button onClick={onClose}>Close</Button>
      </div>
    </Dialog>
  );
}
