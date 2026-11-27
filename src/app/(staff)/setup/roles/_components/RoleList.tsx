import Link from "next/link";
import type { RoleSummary } from "@/server/admin-identity/role-summary";

export interface RoleListProps {
  roles: readonly RoleSummary[];
  selectedId: string;
}

// The roles on the left; the selected one is shown on the right. The choice lives in the URL.
export function RoleList({ roles, selectedId }: RoleListProps) {
  return (
    <div className="roles-l">
      {roles.map((role) => {
        const on = role.id === selectedId;
        return (
          <Link
            key={role.id}
            href={"/setup/roles?role=" + role.id}
            className={on ? "role-i on" : "role-i"}
            aria-current={on ? "true" : undefined}
          >
            <span className="role-n">
              <b>{role.name}</b>
              {role.isSystem ? <span className="role-s">System</span> : null}
            </span>
            <span>
              {role.permissionCount} permissions · {role.resourceCount} {role.resourceCount === 1 ? "resource" : "resources"}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
