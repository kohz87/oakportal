import { PAGES } from "./pages";
import type { NavPage, SetupGroup } from "./types";

export const SETUP_GROUP_ORDER: readonly SetupGroup[] = ["People", "Services", "Templates", "System"];

export interface SetupGroupInfo {
  group: SetupGroup;
  pages: NavPage[];
}

/** The Setup settings groups in sidebar order, each with its visible pages. Empty groups are left out. */
export function setupGroups(): SetupGroupInfo[] {
  return SETUP_GROUP_ORDER.map((group) => ({
    group,
    pages: PAGES.filter((p) => p.section === "setup" && p.setupGroup === group && !p.hidden),
  })).filter((info) => info.pages.length > 0);
}
