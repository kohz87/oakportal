export const AD_HOC_TASK_TITLE = "Ad hoc task";

// The title of a task created without one: "<base> - <company>", cut to 300 characters.
export function defaultTaskTitle(base: string, companyName: string | null): string {
  return (companyName ? base + " - " + companyName : base).slice(0, 300);
}
