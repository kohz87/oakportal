import type { TaskShow } from "./task-show";

// The address of the Tasks tab for a filter. Open is the default, so it leaves ?show= out.
export function taskShowHref(companyId: string, show: TaskShow): string {
  return "/companies/" + companyId + "?tab=tasks" + (show === "open" ? "" : "&show=" + show);
}
