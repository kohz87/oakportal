import type { NavSectionId } from "@/lib/nav/routes";

/** Workplan phase that builds each section. Profile pages (section "home") are phase 0. */
const PHASE_BY_SECTION: Record<NavSectionId, number> = {
  home: 0,
  clients: 1,
  work: 2,
  docs: 3,
  money: 4,
  setup: 5,
};

export function placeholderPhase(section: NavSectionId): number {
  return PHASE_BY_SECTION[section];
}
