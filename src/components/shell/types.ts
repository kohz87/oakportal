export interface ShellUser {
  name: string;
  role: string;
  /** False when the person has no saved conversations. The profile menu lists the page either way; only the Ask Score "Earlier questions" button follows this. Missing counts as true. */
  hasSavedConversations?: boolean;
  /** The running Oakportal version, shown small at the foot of the profile menu. Left out when missing. */
  appVersion?: string;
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
  /** What the count stands for, after the number ("envelopes waiting for a signer"); shown as the badge's tooltip. */
  label?: string;
  /** Where the dock item goes while this count shows; the section's first page when missing. */
  href?: string;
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
  /** The kind, shown at the right ("Company", "Form"). */
  hint?: string;
  /** A second line that tells similar results apart (a UEN, an email, the company a file belongs to). */
  detail?: string;
}

