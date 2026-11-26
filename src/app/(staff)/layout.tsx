import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readSession } from "@/lib/auth/read-session";
import { PermissionError } from "@/lib/errors";
import { listWorkspacesForUser } from "@/lib/workspace/list-workspaces-for-user";
import { isScoreConnected } from "@/server/home/is-score-connected";
import { loadScoreBaseUrl } from "@/server/score/load-score-base-url";
import { loadDockBadges } from "./_shared/load-dock-badges";
import { signOutAction } from "./actions/sign-out-action";
import { switchWorkspaceAction } from "./actions/switch-workspace-action";

export default async function StaffLayout({ children }: Readonly<{ children: ReactNode }>) {
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) {
      redirect(err.message === "Password change required" ? "/change-password" : "/login");
    }
    throw err;
  }
  const workspaceId = ctx.workspaceId;
  const loaded = await readSession();
  if (!loaded) redirect("/login");
  const { user } = loaded;
  const [memberships, badges, connectedScore, scoreBaseUrl] = await Promise.all([
    listWorkspacesForUser(user.id),
    loadDockBadges(ctx),
    isScoreConnected(ctx),
    loadScoreBaseUrl(ctx),
  ]);
  const current = memberships.find((m) => m.workspaceId === workspaceId);
  return (
    <AppShell
      user={{ name: user.name, role: current?.roleName ?? "" }}
      workspaces={memberships.map((m) => ({ id: m.workspaceId, name: m.name }))}
      currentWorkspaceId={workspaceId}
      onSwitchWorkspace={switchWorkspaceAction}
      companies={[]} // filled in Phase 1
      currentCompanyId="all"
      badges={badges}
      notifications={[]}
      signOut={signOutAction}
      connectedScore={connectedScore}
      scoreBaseUrl={scoreBaseUrl}
    >
      {children}
    </AppShell>
  );
}
