import { Suspense, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import { AskScore } from "./AskScore";
import { askScoreAvailable } from "./ask-score/ask-score-available";
import { BackScopeProvider } from "./BackScopeProvider";
import { BackTrail } from "./BackTrail";
import { Dock } from "./Dock";
import { FlashToast } from "./FlashToast";
import type { NewMenuItem } from "./new-menu-items";
import { PopClamp } from "./PopClamp";
import { SearchPalette } from "./SearchPalette";
import { SectionTabs } from "./SectionTabs";
import { TopBar } from "./TopBar";
import { TruncationTitles } from "./TruncationTitles";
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
  /** "<userId>:<workspaceId>": whose bell read marks, Back trail and remembered list pages are kept. */
  notificationScope: string;
  signOut: () => Promise<void>;
  /** The New menu entries this person may finish. */
  newItems: readonly NewMenuItem[];
  connectedScore?: boolean;
  /** The person may open Setup, MCP and agents (to connect Score or change its settings). */
  canSetUpScore?: boolean;
  /** The person may connect Score (mcp update). */
  canConnectScore?: boolean;
  scoreBaseUrl?: string | null;
  /** Server action that finds clients and people for the search palette. */
  searchAction?: (query: string) => Promise<SearchExtraItem[]>;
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
  notificationScope,
  signOut,
  newItems,
  connectedScore = false,
  canSetUpScore = false,
  canConnectScore = false,
  scoreBaseUrl = null,
  searchAction,
  children,
}: AppShellProps) {
  return (
    <ToastProvider>
      <div className="app">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Dock badges={badges} />
        <main className="main" id="main" tabIndex={-1}>
          <TopBar
            user={user}
            workspaces={workspaces}
            currentWorkspaceId={currentWorkspaceId}
            onSwitchWorkspace={onSwitchWorkspace}
            companies={companies}
            currentCompanyId={currentCompanyId}
            notifications={notifications}
            notificationScope={notificationScope}
            signOut={signOut}
            newItems={newItems}
            askScore={askScoreAvailable(connectedScore, canConnectScore) ? { connected: connectedScore } : undefined}
          />
          <SectionTabs badges={badges} />
          <BackScopeProvider scope={notificationScope}>
            {/* Before the page, so the visit is recorded before the page's Back button reads the trail. */}
            <Suspense fallback={null}>
              <BackTrail scope={notificationScope} />
            </Suspense>
            {children}
          </BackScopeProvider>
        </main>
        <AskScore connected={connectedScore} canSetUp={canSetUpScore} canConnect={canConnectScore} scoreBaseUrl={scoreBaseUrl} hasEarlierQuestions={user.hasSavedConversations !== false} />
        <SearchPalette search={searchAction} />
        <PopClamp />
        <TruncationTitles />
        <FlashToast />
      </div>
    </ToastProvider>
  );
}
