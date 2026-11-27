import type { HomeItem } from "@/server/home/home-item";

// A late filing opens the deadline and says how late ("3 days late"); anything else that is stuck gets "Fix".
export function needAFixRow(item: HomeItem): { action: string; context: string } {
  if (item.source !== "overdue-deadline") return { action: "Fix", context: item.context };
  return { action: "Open", context: item.pill === null ? item.context : item.pill.replace(/^Start here · /, "") };
}
