import type { HomeItem } from "@/server/home/home-item";
import { deadlineRowText } from "./deadline-row-text";

// A late filing opens the deadline and names the filing first; anything else that is stuck gets "Fix".
export function needAFixRow(item: HomeItem): { action: string; title: string; context: string } {
  const text = (item.source === "overdue-deadline" ? deadlineRowText(item) : null) ?? { title: item.title, context: item.context };
  return { action: item.source === "overdue-deadline" ? "Open" : "Fix", ...text };
}
