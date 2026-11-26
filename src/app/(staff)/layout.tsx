import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readSession } from "@/lib/auth/read-session";
import { PermissionError } from "@/lib/errors";
import { listWorkspacesForUser } from "@/lib/workspace/list-workspaces-for-user";
import { signOutAction } from "./actions/sign-out-action";
import { switchWorkspaceAction } from "./actions/switch-workspace-action";

export default async function StaffLayout({ children }: Readonly<{ children: ReactNode }>) {
  let workspaceId: string;
  try {
    workspaceId = (await requireCtx()).workspaceId;
  } catch (err) {
    if (err instanceof PermissionError) {
      redirect(err.message === "Password change required" ? "/change-password" : "/login");
    }
    throw err;
  }
  const loaded = await readSession();
  if (!loaded) redirect("/login");
  const { user } = loaded;
  const memberships = await listWorkspacesForUser(user.id);
  const current = memberships.find((m) => m.workspaceId === workspaceId);
  return (
    <AppShell
      user={{ name: user.name, role: current?.roleName ?? "" }}
      workspaces={memberships.map((m) => ({ id: m.workspaceId, name: m.name }))}
      currentWorkspaceId={workspaceId}
      onSwitchWorkspace={switchWorkspaceAction}
      companies={[]} // filled in Phase 1
      currentCompanyId="all"
      badges={{}}
      notifications={[]}
      signOut={signOutAction}
      connectedScore={false}
    >
      {children}
    </AppShell>
  );
}
