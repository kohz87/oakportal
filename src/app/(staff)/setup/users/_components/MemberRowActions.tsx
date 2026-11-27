"use client";

import { useState } from "react";
import { Button, type SelectOption } from "@/components/ui";
import type { MemberRow } from "../_lib/to-member-rows";
import { EditMemberDialog } from "./EditMemberDialog";
import { RemoveMemberDialog } from "./RemoveMemberDialog";

export interface MemberRowActionsProps {
  member: MemberRow;
  roles: readonly SelectOption[];
  canUpdate: boolean;
  canRemove: boolean;
}

// One Edit (pen) button per row, as in the mockup; the Edit user dialog holds the role, suspend and remove.
export function MemberRowActions({ member, roles, canUpdate, canRemove }: MemberRowActionsProps) {
  const [dialog, setDialog] = useState<"edit" | "remove" | null>(null);
  const close = () => setDialog(null);
  return (
    <>
      <Button size="sm" icon="pen" aria-label={"Edit " + member.name} onClick={() => setDialog("edit")}>
        <span className="lbl">Edit</span>
      </Button>
      {dialog === "edit" ? (
        <EditMemberDialog
          member={member}
          roles={roles}
          canUpdate={canUpdate}
          canRemove={canRemove}
          onClose={close}
          onRemove={() => setDialog("remove")}
        />
      ) : null}
      {dialog === "remove" ? <RemoveMemberDialog member={member} onClose={close} /> : null}
    </>
  );
}
