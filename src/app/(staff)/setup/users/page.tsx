import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState, PageHead, type SelectOption } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listRoles } from "@/server/admin-identity/list-roles";
import { listWorkspaceUsers } from "@/server/admin-identity/list-workspace-users";
import { InviteUserDialog } from "./_components/InviteUserDialog";
import { UsersTable } from "./_components/UsersTable";
import { toMemberRows } from "./_lib/to-member-rows";

export const metadata: Metadata = { title: "Users · Oakportal" };

// Staff accounts in this workspace: who they are, their role and status, and the row actions this person may use.
export default async function Page() {
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  try {
    const [users, canSeeRoles, canCreate, canUpdate, canRemove] = await Promise.all([
      listWorkspaceUsers(ctx),
      hasPermission(ctx, "roles", "read"),
      hasPermission(ctx, "users", "create"),
      hasPermission(ctx, "users", "update"),
      hasPermission(ctx, "users", "delete"),
    ]);
    const roles: SelectOption[] = canSeeRoles
      ? (await listRoles(ctx)).map((role) => ({ value: role.id, label: role.name }))
      : [];
    return (
      <>
        <PageHead
          breadcrumb="Setup · People"
          title="Users"
          subtitle="Staff accounts and their roles"
          actions={canCreate && roles.length > 0 ? <InviteUserDialog roles={roles} /> : null}
        />
        <section className="card">
          <UsersTable rows={toMemberRows(users, ctx.userId)} roles={roles} canUpdate={canUpdate} canRemove={canRemove} />
        </section>
      </>
    );
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <>
          <PageHead breadcrumb="Setup · People" title="Users" />
          <EmptyState title="You cannot view users." />
        </>
      );
    }
    throw err;
  }
}
