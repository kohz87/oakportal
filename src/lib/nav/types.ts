export type NavSectionId = "home" | "clients" | "work" | "docs" | "money" | "setup" | "profile";

export type SetupGroup = "People" | "Services" | "Templates" | "System";

export interface NavSection {
  id: NavSectionId;
  label: string;
  /** Icon name from the approved mockup's ICONS map. */
  icon: string;
  firstPath: string;
}

export interface NavPage {
  id: string;
  label: string;
  section: NavSectionId;
  setupGroup?: SetupGroup;
  /** Next.js route path, with dynamic segments in brackets, e.g. /companies/[id]. */
  path: string;
  /** Not shown in the sidebar; reached from its parent page. */
  hidden?: boolean;
  parent?: string;
  /** Key for the live count shown next to the page in the sidebar. */
  badgeKey?: string;
}
