/** The Deadlines page with this one deadline's panel open. */
export function openDeadlineHref(deadlineId: string): string {
  return "/deadlines?deadline=" + encodeURIComponent(deadlineId);
}
