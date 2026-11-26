const MESSAGES: Record<string, string> = {
  unauthorized: "Score rejected the signature. Check the secret for this trigger in Setup.",
  not_found: "Score does not know this trigger. Check the trigger address in Setup.",
  deleted: "This trigger was deleted in Score. Set up a new one in Setup.",
  too_large: "The content is too large for Score.",
  not_json: "Score refused the content format.",
  rate_limited: "Score is receiving too many calls. Try again in a minute.",
  trigger_busy: "This trigger already has open jobs in Score. Try again later.",
  not_ready: "Score has no team room ready yet. Set one up in Score, then try again.",
  unexpected: "Score answered in a way Oakportal does not understand.",
};

// The sentence a person sees for a failed Score call.
export function scoreFailureMessage(code: string): string {
  return MESSAGES[code] ?? "Score could not start this. Try again later.";
}
