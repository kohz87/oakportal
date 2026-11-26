import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getRolePermissions } from "@/server/admin-identity/get-role-permissions";
import { listRoles } from "@/server/admin-identity/list-roles";
import { CreateRoleDialog } from "./_components/CreateRoleDialog";
import { RoleCardHeader } from "./_components/RoleCardHeader";
import { RoleList } from "./_components/RoleList";
import { RolePermissionEditor } from "./_components/RolePermissionEditor";

export const metadata: Metadata = { title: "Roles · Oakportal" };

// Roles on the left; the selected role's permission matrix on the right. System roles are read only.
export default async function Page(props: { searchParams: Promise<{ role?: string }> }) {
  const { role: requestedRole } = await props.searchParams;
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  try {
    const [roles, canCreate, canUpdate, canDelete] = await Promise.all([
      listRoles(ctx),
      hasPermission(ctx, "roles", "create"),
      hasPermission(ctx, "roles", "update"),
      hasPermission(ctx, "roles", "delete"),
    ]);
    const selectedId = roles.find((role) => role.id === requestedRole)?.id ?? roles[0]?.id;
    const head = (
      <PageHead
        breadcrumb="Setup · People"
        title="Roles and permissions"
        subtitle="System roles are fixed; your own roles can be edited"
        actions={canCreate ? <CreateRoleDialog /> : null}
      />
    );
    if (!selectedId) {
      return (
        <>
          {head}
          <EmptyState title="No roles yet." />
        </>
      );
    }
    const view = await getRolePermissions(ctx, { roleId: selectedId });
    const editable = canUpdate && !view.role.isSystem;
    return (
      <>
        {head}
        <div className="row">
          <section className="card roles-side">
            <RoleList roles={roles} selectedId={selectedId} />
          </section>
          <section className="card grow">
            <RoleCardHeader key={"h-" + view.role.id} role={view.role} canRename={editable} canDelete={canDelete} />
            <RolePermissionEditor key={view.role.id} roleId={view.role.id} matrix={view.matrix} canEdit={editable} />
          </section>
        </div>
      </>
    );
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <>
          <PageHead breadcrumb="Setup · People" title="Roles and permissions" />
          <EmptyState title="You cannot view roles." />
        </>
      );
    }
    throw err;
  }
}
