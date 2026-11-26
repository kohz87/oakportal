"use client";

import { useState } from "react";
import { Button, type SelectOption } from "@/components/ui";
import { FormActionButton } from "../../../_shared/FormActionButton";
import type { MemberRow } from "../_lib/to-member-rows";
import { setMemberActiveAction } from "../actions/set-member-active-action";
import { ChangeRoleDialog } from "./ChangeRoleDialog";
import { RemoveMemberDialog } from "./RemoveMemberDialog";

export interface MemberRowActionsProps {
  member: MemberRow;
  roles: readonly SelectOption[];
  canUpdate: boolean;
  canRemove: boolean;
}

// Row buttons. Nobody suspends or removes their own account here; the server refuses it too.
export function MemberRowActions({ member, roles, canUpdate, canRemove }: MemberRowActionsProps) {
  const [dialog, setDialog] = useState<"role" | "remove" | null>(null);
  const close = () => setDialog(null);
  const suspended = member.status === "SUSPENDED";
  return (
    <span className="acts">
      {canUpdate && roles.length > 0 ? (
        <Button size="sm" onClick={() => setDialog("role")}>Change role</Button>
      ) : null}
      {canUpdate && !member.isSelf ? (
        <FormActionButton
          label={suspended ? "Reactivate" : "Suspend"}
          action={setMemberActiveAction}
          fields={{ userId: member.userId, active: suspended ? "true" : "false" }}
        />
      ) : null}
      {canRemove && !member.isSelf ? (
        <Button size="sm" variant="danger" onClick={() => setDialog("remove")}>Remove</Button>
      ) : null}
      {dialog === "role" ? <ChangeRoleDialog member={member} roles={roles} onClose={close} /> : null}
      {dialog === "remove" ? <RemoveMemberDialog member={member} onClose={close} /> : null}
    </span>
  );
}
