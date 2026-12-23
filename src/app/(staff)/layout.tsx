import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
import { AppShell } from "@/components/shell/AppShell";
import { StuckUpdateNudge } from "@/components/shell/StuckUpdateNudge";
import { NO_ACCESS_MESSAGE } from "@/lib/auth/no-access-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readSession } from "@/lib/auth/read-session";
import { PermissionError } from "@/lib/errors";
import { bundledFonts } from "@/lib/pdf-fonts/bundled-fonts";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getBuildInfo } from "@/lib/version/get-build-info";
import { listWorkspacesForUser } from "@/lib/workspace/list-workspaces-for-user";
import { hasSavedConversations } from "@/server/assistant/has-saved-conversations";
import { isScoreConnected } from "@/server/home/is-score-connected";
import { listNotifications } from "@/server/shell/list-notifications";
import { loadScoreBaseUrl } from "@/server/score/load-score-base-url";
import { loadDockBadges } from "./_shared/load-dock-badges";
import { loadNewMenuItems } from "./_shared/load-new-menu-items";
import { loadShellCompanies } from "./_shared/load-shell-companies";
import { readShellCookies } from "./_shared/read-shell-cookies";
import { searchPaletteAction } from "./actions/search-palette-action";
import { signOutAction } from "./actions/sign-out-action";
import { switchWorkspaceAction } from "./actions/switch-workspace-action";

// Every staff page depends on the signed-in person, so none is pre-rendered at build time (the public build has no session).
export const dynamic = "force-dynamic";

export default async function StaffLayout({ children }: Readonly<{ children: ReactNode }>) {
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) {
      if (err.message === "Password change required") redirect("/change-password");
      // Signed in, but the membership or workspace is gone: say that, not that the session ended.
      redirect(err.message === NO_ACCESS_MESSAGE ? "/login?access=1" : "/login?expired=1");
    }
    throw err;
  }
  const workspaceId = ctx.workspaceId;
  const loaded = await readSession();
  if (!loaded) redirect("/login?expired=1");
  const { user } = loaded;
  const shellCookies = await readShellCookies();
  const [memberships, badges, connectedScore, canSetUpScore, canConnectScore, scoreBaseUrl, shellCompanies, notifications, savedConversations, newItems] = await Promise.all([
    listWorkspacesForUser(user.id),
    loadDockBadges(ctx),
    isScoreConnected(ctx),
    hasPermission(ctx, "mcp", "read"),
    hasPermission(ctx, "mcp", "update"),
    loadScoreBaseUrl(ctx),
    loadShellCompanies(ctx, shellCookies.companyId),
    listNotifications(ctx),
    hasSavedConversations(ctx),
    loadNewMenuItems(ctx),
  ]);
  const appVersion = getBuildInfo().version;
  const current = memberships.find((m) => m.workspaceId === workspaceId);
  return (
    <>
      <AppShell
        user={{ name: user.name, role: current?.roleName ?? "", hasSavedConversations: savedConversations, appVersion: appVersion === "unknown" ? undefined : appVersion }}
        workspaces={memberships.map((m) => ({ id: m.workspaceId, name: m.name }))}
        currentWorkspaceId={workspaceId}
        onSwitchWorkspace={switchWorkspaceAction}
        companies={shellCompanies.companies}
        currentCompanyId={shellCompanies.currentId ?? "all"}
        badges={badges}
        notifications={notifications}
        notificationScope={user.id + ":" + workspaceId}
        signOut={signOutAction}
        newItems={newItems}
        searchAction={searchPaletteAction}
        connectedScore={connectedScore}
        canSetUpScore={canSetUpScore}
        canConnectScore={canConnectScore}
        scoreBaseUrl={scoreBaseUrl}
      >
        <DocumentFontsProvider fonts={bundledFonts()}>{children}</DocumentFontsProvider>
      </AppShell>
      <StuckUpdateNudge />
    </>
  );
}
