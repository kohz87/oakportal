"use client";

import { Button, Dialog } from "@/components/ui";
import { FormActionButton } from "../../../_shared/FormActionButton";
import type { MemberRow } from "../_lib/to-member-rows";
import { removeMemberAction } from "../actions/remove-member-action";

export interface RemoveMemberDialogProps {
  member: MemberRow;
  onClose: () => void;
}

// Removal leaves the account and any other workspace alone; the audit trail keeps the history.
export function RemoveMemberDialog({ member, onClose }: RemoveMemberDialogProps) {
  return (
    <Dialog open onClose={onClose} label={"Remove " + member.name}>
      <h2>Remove {member.name}?</h2>
      <p className="foot-note">
        They lose access to this workspace and their sessions here end. Their account and any other workspace stay as they are.
      </p>
      <div className="svc-actions">
        <Button onClick={onClose}>Cancel</Button>
        <FormActionButton
          label="Remove from workspace"
          variant="danger"
          action={removeMemberAction}
          fields={{ userId: member.userId }}
        />
      </div>
    </Dialog>
  );
}
