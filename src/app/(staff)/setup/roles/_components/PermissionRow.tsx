import type { MatrixRow } from "@/server/admin-identity/build-permission-matrix";
import { MATRIX_ACTIONS } from "../_lib/matrix-columns";
import { RESOURCE_LABELS } from "../_lib/resource-labels";

export interface PermissionRowProps {
  row: MatrixRow;
  disabled: boolean;
}

// One resource: its name, then a checkbox per action. A checked box posts as "resource:ACTION".
export function PermissionRow({ row, disabled }: PermissionRowProps) {
  const label = RESOURCE_LABELS[row.resource];
  return (
    <>
      <span>{label}</span>
      {MATRIX_ACTIONS.map((column) => (
        <span key={column.action}>
          <input
            type="checkbox"
            name="grants"
            value={row.resource + ":" + column.action}
            defaultChecked={row.grants[column.action]}
            disabled={disabled}
            aria-label={label + " " + column.label}
          />
        </span>
      ))}
    </>
  );
}
