import Link from "next/link";
import { CompanySelect } from "./CompanySelect";
import { NewMenu } from "./NewMenu";
import type { NewMenuItem } from "./new-menu-items";
import { Notifications } from "./Notifications";
import { ProfileMenu } from "./ProfileMenu";
import { ScoreTopButton } from "./ScoreTopButton";
import { SearchTrigger } from "./SearchTrigger";
import { TopBarHeight } from "./TopBarHeight";
import { TopBarPickers } from "./TopBarPickers";
import { ThemeToggle } from "./ThemeToggle";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import type { CompanyOption, NotificationItem, ShellUser, WorkspaceOption } from "./types";

export interface TopBarProps {
  user: ShellUser;
  workspaces: readonly WorkspaceOption[];
  currentWorkspaceId: string;
  onSwitchWorkspace: (workspaceId: string) => Promise<void>;
  companies: readonly CompanyOption[];
  currentCompanyId: string;
  notifications: readonly NotificationItem[];
  notificationScope: string;
  signOut: () => Promise<void>;
  /** The New menu entries this person may finish. */
  newItems: readonly NewMenuItem[];
  /** Shows the Ask Score button on narrow screens (where the round button is not drawn); left out when the person has no Ask Score. */
  askScore?: { connected: boolean };
}

/** Top bar inside the main column: brand, workspace picker (only with 2+ workspaces), company picker, search, New, theme, bell, profile. */
export function TopBar({
  user,
  workspaces,
  currentWorkspaceId,
  onSwitchWorkspace,
  companies,
  currentCompanyId,
  notifications,
  notificationScope,
  signOut,
  askScore,
  newItems,
}: TopBarProps) {
  return (
    <header className="top">
      <TopBarHeight />
      <Link href="/" className="brand" title="Oakportal home">
        <span className="mk" aria-hidden="true">O</span>
        <b>Oakportal</b>
      </Link>
      <TopBarPickers hasWorkspaces={workspaces.length >= 2} summary={companies.find((company) => company.id === currentCompanyId)?.name ?? "All companies"} filtered={companies.some((company) => company.id === currentCompanyId)}>
        {workspaces.length >= 2 ? (
          <WorkspaceSwitcher workspaces={workspaces} currentId={currentWorkspaceId} onSwitch={onSwitchWorkspace} />
        ) : null}
        <CompanySelect companies={companies} value={currentCompanyId} />
      </TopBarPickers>
      <SearchTrigger />
      <span className="sp">
        {askScore ? <ScoreTopButton connected={askScore.connected} /> : null}
        <NewMenu items={newItems} />
        <ThemeToggle />
        <Notifications items={notifications} scope={notificationScope} workspaceName={workspaces.find((w) => w.id === currentWorkspaceId)?.name} />
        <ProfileMenu user={user} signOut={signOut} />
      </span>
    </header>
  );
}
