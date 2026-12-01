// The completion pill on a form: "No responses yet" until someone finishes it, then the share of people who started and finished.
export function completionText(responses: number, completion: number | null): string {
  if (responses === 0 || completion === null) return "No responses yet";
  return completion + "% completion";
}
