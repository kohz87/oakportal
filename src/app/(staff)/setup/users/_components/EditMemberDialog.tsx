"use client";

import { Button, Dialog, type SelectOption } from "@/components/ui";
import { FormActionButton } from "../../../_shared/FormActionButton";
import type { MemberRow } from "../_lib/to-member-rows";
import { setMemberActiveAction } from "../actions/set-member-active-action";
import { unlinkMicrosoftAccountAction } from "../actions/unlink-microsoft-account-action";
import { ChangeRoleForm } from "./ChangeRoleForm";

export interface EditMemberDialogProps {
  member: MemberRow;
  roles: readonly SelectOption[];
  canUpdate: boolean;
  canRemove: boolean;
  onClose: () => void;
  onRemove: () => void;
}

// The Edit user dialog: the role, suspend or reactivate, unlink a Microsoft account, and remove. Nobody suspends or removes their own account
// here; the server refuses it too.
export function EditMemberDialog({ member, roles, canUpdate, canRemove, onClose, onRemove }: EditMemberDialogProps) {
  const suspended = member.status === "SUSPENDED";
  const hasRoleForm = canUpdate && roles.length > 0;
  const showActs = !hasRoleForm || (!member.isSelf && (canUpdate || canRemove)) || (canUpdate && member.microsoftLinked);
  return (
    <Dialog open onClose={onClose} label={"Edit " + member.name}>
      <h2>Edit user</h2>
      <p className="foot-note">{member.name} · {member.email} · Status: {member.statusLabel}</p>
      {showActs ? (
      <div className="acts">
        {canUpdate && !member.isSelf ? (
          <FormActionButton
            label={suspended ? "Reactivate" : "Suspend"}
            action={setMemberActiveAction}
            fields={{ userId: member.userId, active: suspended ? "true" : "false" }}
          />
        ) : null}
        {canUpdate && member.microsoftLinked ? (
          <FormActionButton label="Unlink Microsoft account" action={unlinkMicrosoftAccountAction} fields={{ userId: member.userId }} />
        ) : null}
        {canRemove && !member.isSelf ? <Button variant="danger" onClick={onRemove}>Remove</Button> : null}
        {hasRoleForm ? null : <Button onClick={onClose}>Close</Button>}
      </div>
      ) : null}
      {hasRoleForm ? <ChangeRoleForm member={member} roles={roles} onDone={onClose} /> : null}
    </Dialog>
  );
}
