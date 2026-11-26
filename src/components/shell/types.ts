export interface ShellUser {
  name: string;
  role: string;
}

export interface WorkspaceOption {
  id: string;
  name: string;
}

export interface CompanyOption {
  id: string;
  name: string;
}

export interface BadgeInfo {
  count: number;
  tone?: "red" | "ink";
}

/** Live counts. The dock is keyed by section id (e.g. "work"); page tabs by a page's badgeKey (e.g. "overdue"). */
export type BadgeMap = Record<string, BadgeInfo>;

export interface NotificationItem {
  id: string;
  title: string;
  detail?: string;
  href?: string;
}

export interface SearchExtraItem {
  id: string;
  label: string;
  href: string;
  hint?: string;
}

export interface ScoreMessage {
  id: number;
  who: "me" | "score";
  text: string;
}
