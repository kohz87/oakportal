"use client";

import { useCallback, useState } from "react";
import { Button, Pill } from "@/components/ui";
import type { RoleSummary } from "@/server/admin-identity/role-summary";
import { FormActionButton } from "../../../_shared/FormActionButton";
import { deleteRoleAction } from "../actions/delete-role-action";
import { ROLE_FORM_ID } from "../_lib/matrix-columns";
import { RenameRoleDialog } from "./RenameRoleDialog";

export interface RoleCardHeaderProps {
  role: RoleSummary;
  canRename: boolean;
  canDelete: boolean;
  /** True when this person may save the matrix of this (custom) role. */
  canSave: boolean;
}

// The title of the selected role, with rename and delete for custom roles. A role with people in it cannot be deleted.
export function RoleCardHeader({ role, canRename, canDelete, canSave }: RoleCardHeaderProps) {
  const [renaming, setRenaming] = useState(false);
  const close = useCallback(() => setRenaming(false), []);
  const editable = !role.isSystem;
  return (
    <div className="card-h">
      <div className="roles-title">
        <h2>
          {role.name} {role.isSystem ? <Pill tone="grey">System role</Pill> : null}
        </h2>
        <span className="s">{role.description}</span>
      </div>
      {role.isSystem ? <span className="s">Read only</span> : null}
      {editable ? (
        <span className="acts">
          {canRename ? <Button size="sm" onClick={() => setRenaming(true)}>Rename</Button> : null}
          {canDelete && role.memberCount === 0 ? (
            <FormActionButton label="Delete role" doneText="Role deleted" variant="danger" action={deleteRoleAction} fields={{ roleId: role.id }} />
          ) : null}
          {canDelete && role.memberCount > 0 ? (
            <span className="foot-note">Move its {role.memberCount} {role.memberCount === 1 ? "person" : "people"} before deleting</span>
          ) : null}
          {canSave ? <Button size="sm" variant="primary" type="submit" form={ROLE_FORM_ID}>Save changes</Button> : null}
        </span>
      ) : null}
      {renaming ? <RenameRoleDialog role={role} onClose={close} /> : null}
    </div>
  );
}
