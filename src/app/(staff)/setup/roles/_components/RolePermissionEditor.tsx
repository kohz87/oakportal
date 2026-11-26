"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { MatrixRow } from "@/server/admin-identity/build-permission-matrix";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { setRolePermissionsAction } from "../actions/set-role-permissions-action";
import { MATRIX_ACTIONS } from "../_lib/matrix-columns";
import { PermissionRow } from "./PermissionRow";

export interface RolePermissionEditorProps {
  roleId: string;
  matrix: MatrixRow[];
  canEdit: boolean;
}

// The matrix for one role. Saving posts every checked box; the server diffs them against what is stored.
export function RolePermissionEditor({ roleId, matrix, canEdit }: RolePermissionEditorProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(setRolePermissionsAction, null);
  return (
    <form action={formAction} className="roles-form">
      <input type="hidden" name="roleId" value={roleId} />
      <div className="perm perm-5">
        <b>Resource</b>
        {MATRIX_ACTIONS.map((column) => (
          <b key={column.action}>{column.label}</b>
        ))}
        {matrix.map((row) => (
          <PermissionRow key={row.resource} row={row} disabled={!canEdit} />
        ))}
      </div>
      <FormError state={state} />
      {canEdit ? (
        <div className="svc-actions">
          {state?.ok ? <span className="foot-note" role="status">Saved</span> : null}
          <Button type="submit" variant="primary" disabled={pending}>Save changes</Button>
        </div>
      ) : (
        <p className="foot-note">System roles are fixed and cannot be changed.</p>
      )}
    </form>
  );
}
