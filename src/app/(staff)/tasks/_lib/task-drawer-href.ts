// The /tasks link that opens one task in the drawer, keeping the filters of the base link.
export function taskDrawerHref(base: string, taskId: string): string {
  return base + (base.includes("?") ? "&" : "?") + "task=" + encodeURIComponent(taskId);
}
