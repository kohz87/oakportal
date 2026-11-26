import "@/styles/index.css";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readSession } from "@/lib/auth/read-session";
import { PermissionError } from "@/lib/errors";
import { listWorkspacesForUser } from "@/lib/workspace/list-workspaces-for-user";
import { signOut, switchWorkspace } from "./shell-actions";

export default async function StaffLayout({ children }: Readonly<{ children: ReactNode }>) {
  let workspaceId: string;
  try {
    workspaceId = (await requireCtx()).workspaceId;
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  const loaded = await readSession();
  if (!loaded) redirect("/login");
  const { user } = loaded;
  if (user.mustChangePassword) redirect("/change-password");
  const memberships = await listWorkspacesForUser(user.id);
  const current = memberships.find((m) => m.workspaceId === workspaceId);
  return (
    <AppShell
      user={{ name: user.name, role: current?.roleName ?? "" }}
      workspaces={memberships.map((m) => ({ id: m.workspaceId, name: m.name }))}
      currentWorkspaceId={workspaceId}
      onSwitchWorkspace={switchWorkspace}
      companies={[]} // filled in Phase 1
      currentCompanyId="all"
      badges={{}}
      notifications={[]}
      signOut={signOut}
      connectedScore={false}
    >
      {children}
    </AppShell>
  );
}
