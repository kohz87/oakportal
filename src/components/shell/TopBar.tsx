import Link from "next/link";
import { CompanySelect } from "./CompanySelect";
import { NewMenu } from "./NewMenu";
import { Notifications } from "./Notifications";
import { ProfileMenu } from "./ProfileMenu";
import { SearchTrigger } from "./SearchTrigger";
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
}: TopBarProps) {
  return (
    <header className="top">
      <Link href="/" className="brand" title="Oakportal home">
        <span className="mk" aria-hidden="true">O</span>
        <b>Oakportal</b>
      </Link>
      {workspaces.length >= 2 ? (
        <WorkspaceSwitcher workspaces={workspaces} currentId={currentWorkspaceId} onSwitch={onSwitchWorkspace} />
      ) : null}
      <CompanySelect companies={companies} value={currentCompanyId} />
      <SearchTrigger />
      <span className="sp">
        <NewMenu />
        <ThemeToggle />
        <Notifications items={notifications} scope={notificationScope} />
        <ProfileMenu user={user} signOut={signOut} />
      </span>
    </header>
  );
}
