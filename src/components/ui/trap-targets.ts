// The app-root siblings that are made inert while a trapped panel is open.
const ROOT_SIBLINGS = "#main, main, [data-app-root-sibling], nav.side, header.top";
// A panel marked data-keep-top-bar (the Ask Score side sheet, which starts below the top bar) leaves the top bar usable: only the
// page under it, and the dock, are held inert.
const BESIDE_TOP_BAR = "#main > :not(header.top), [data-app-root-sibling], nav.side";

export interface TrapRoot {
  querySelectorAll(selector: string): ArrayLike<HTMLElement>;
}

// The elements to hold inert while `container` traps focus. An element that contains the panel is never one of them.
export function trapTargets(root: TrapRoot, container: HTMLElement): HTMLElement[] {
  const selector = container.hasAttribute("data-keep-top-bar") ? BESIDE_TOP_BAR : ROOT_SIBLINGS;
  return Array.from(root.querySelectorAll(selector)).filter((element) => !element.contains(container));
}
