/** The overdue list with one deadline's panel open, so closing it stays among the late ones (Home's overdue rows). */
export function overdueDeadlineHref(deadlineId: string): string {
  return "/deadlines?view=table&overdue=1&deadline=" + encodeURIComponent(deadlineId);
}
