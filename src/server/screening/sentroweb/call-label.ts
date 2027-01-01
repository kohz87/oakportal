import { CALLS } from "./selectors";

// The name of a call of the page for the log. Every address that is not known is only "other", for it can hold an account, a name or a report.
export function callLabel(pathname: string): keyof typeof CALLS | "other" {
  for (const label of Object.keys(CALLS) as (keyof typeof CALLS)[]) if (pathname.endsWith(CALLS[label])) return label;
  return "other";
}
