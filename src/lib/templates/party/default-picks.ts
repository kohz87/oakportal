import type { Party, PartyRule } from "./party-types";

// The people ticked when the wizard opens: everyone when the template says so. Nobody otherwise, even when there is only one candidate.
export function defaultPicks(rule: PartyRule, candidates: readonly Party[]): string[] {
  return rule.defaultAll ? candidates.map((party) => party.key) : [];
}
