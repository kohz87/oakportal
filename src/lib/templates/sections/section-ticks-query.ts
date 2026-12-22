import type { SectionTicks } from "./decide-sections";

// Ticks as the query of the preview link: "?on=a&off=b", or "" without any.
export function sectionTicksQuery(ticks: SectionTicks): string {
  const query = new URLSearchParams(Object.entries(ticks).map(([id, on]) => [on ? "on" : "off", id])).toString();
  return query && "?" + query;
}
