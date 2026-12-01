export interface ServiceSetupFlags {
  /** The service has no rules and its service type defines none. */
  noRulesOnType: boolean;
  /** A rule of the service type has no published version, so it plans nothing. */
  ruleNotPublished: boolean;
  /** The service has rules but all are switched off. */
  allRulesOff: boolean;
  /** A rule is waiting for a value (a parameter) before it can plan. */
  rulesNeedInput: boolean;
  /** The client has no financial year end, which year-based rules need. */
  noYearEnd: boolean;
  /** No rule could take part in the plan. */
  noPlannableRules: boolean;
  /** Planned deadlines held back because the client already has a close match. */
  heldBack: number;
}

// The reasons a service may get fewer deadlines than expected, in plain words for the confirm dialog.
export function serviceSetupNotes(flags: ServiceSetupFlags): string[] {
  const notes: string[] = [];
  if (flags.noRulesOnType) notes.push("This kind of service has no deadline rules yet. Add them in Setup, Deadline rules, then try again.");
  if (flags.ruleNotPublished) notes.push("A deadline rule for this service has not been published, so it cannot plan deadlines yet.");
  if (flags.allRulesOff) notes.push("All of this service's deadline rules are switched off.");
  if (flags.rulesNeedInput) notes.push("A deadline rule still needs a value (see Parameters on this panel) before it can plan deadlines.");
  if (flags.noYearEnd) notes.push("The client has no financial year end, so year-based deadlines cannot be planned.");
  if (flags.noPlannableRules && !flags.noRulesOnType && !flags.allRulesOff) notes.push("No deadline rule can plan deadlines for this service right now.");
  if (flags.heldBack > 0) {
    notes.push(flags.heldBack === 1 ? "1 deadline was held back because the client already has a similar one. Check it on the Deadlines page." : flags.heldBack + " deadlines were held back because the client already has similar ones. Check them on the Deadlines page.");
  }
  return notes;
}
