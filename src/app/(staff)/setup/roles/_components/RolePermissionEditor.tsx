"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState } from "react";
import type { MatrixRow } from "@/server/admin-identity/build-permission-matrix";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { setRolePermissionsAction } from "../actions/set-role-permissions-action";
import { MATRIX_ACTIONS, ROLE_FORM_ID } from "../_lib/matrix-columns";
import { PermissionRow } from "./PermissionRow";

export interface RolePermissionEditorProps {
  roleId: string;
  matrix: MatrixRow[];
  canEdit: boolean;
}

// The matrix for one role. Saving (the card header's Save changes button, linked by form id) posts every checked box;
// the server diffs them against what is stored.
export function RolePermissionEditor({ roleId, matrix, canEdit }: RolePermissionEditorProps) {
  const [state, formAction] = useActionState<ActionState, FormData>(setRolePermissionsAction, null);
  useSavedToast(state, "Permissions saved");
  return (
    <form action={formAction} className="roles-form" id={ROLE_FORM_ID}>
      <input type="hidden" name="roleId" value={roleId} />
      <div className="perm perm-5">
        <b>Module</b>
        {MATRIX_ACTIONS.map((column) => (
          <b key={column.action}>{column.label}</b>
        ))}
        {matrix.map((row) => (
          <PermissionRow key={row.resource} row={row} disabled={!canEdit} />
        ))}
      </div>
      <FormError state={state} />
    </form>
  );
}
