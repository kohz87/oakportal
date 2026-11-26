import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import { AskScore } from "./AskScore";
import { Dock } from "./Dock";
import { SearchPalette } from "./SearchPalette";
import { SectionTabs } from "./SectionTabs";
import { TopBar } from "./TopBar";
import type {
  BadgeMap,
  CompanyOption,
  NotificationItem,
  SearchExtraItem,
  ShellUser,
  WorkspaceOption,
} from "./types";

export interface AppShellProps {
  user: ShellUser;
  workspaces: readonly WorkspaceOption[];
  currentWorkspaceId: string;
  onSwitchWorkspace: (workspaceId: string) => Promise<void>;
  companies: readonly CompanyOption[];
  currentCompanyId: string;
  badges: BadgeMap;
  notifications: readonly NotificationItem[];
  signOut: () => Promise<void>;
  connectedScore?: boolean;
  scoreBaseUrl?: string | null;
  searchItems?: readonly SearchExtraItem[];
  children: ReactNode;
}

/** The staff app frame: dock, top bar, section tabs, page content, Ask Score and search. Server-safe. */
export function AppShell({
  user,
  workspaces,
  currentWorkspaceId,
  onSwitchWorkspace,
  companies,
  currentCompanyId,
  badges,
  notifications,
  signOut,
  connectedScore = false,
  scoreBaseUrl = null,
  searchItems = [],
  children,
}: AppShellProps) {
  return (
    <ToastProvider>
      <div className="app">
        <Dock badges={badges} />
        <main className="main" id="main">
          <TopBar
            user={user}
            workspaces={workspaces}
            currentWorkspaceId={currentWorkspaceId}
            onSwitchWorkspace={onSwitchWorkspace}
            companies={companies}
            currentCompanyId={currentCompanyId}
            notifications={notifications}
            signOut={signOut}
          />
          <SectionTabs badges={badges} />
          {children}
        </main>
        <AskScore connected={connectedScore} scoreBaseUrl={scoreBaseUrl} />
        <SearchPalette extraItems={searchItems} />
      </div>
    </ToastProvider>
  );
}
