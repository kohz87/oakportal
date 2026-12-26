// The page was read by a reload of the browser tab, not by opening its address or a link.
export function wasReloaded(): boolean {
  return (window.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
}
