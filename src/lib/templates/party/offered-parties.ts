import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import type { Party, PartyRule } from "./party-types";

// The people of one company list that a rule offers, their posts in words. A company cannot hold a director's or officer's post in the lists
// that are for people.
export function offeredParties(rule: PartyRule, source: "officers" | "shareholders", parties: readonly Party[]): Party[] {
  if (!rule.sources.includes(source)) return [];
  const officersOnly = rule.sources.length === 1 && rule.sources[0] === "officers";
  return parties
    .filter((party) => source !== "officers" || rule.officerRoles.length === 0 || party.roles.some((role) => rule.officerRoles.includes(role)))
    .filter((party) => !officersOnly || !party.corporate)
    .map((party) => ({ ...party, roles: party.roles.map(formatOfficerRole) }));
}
