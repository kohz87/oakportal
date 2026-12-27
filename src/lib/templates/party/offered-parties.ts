import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import type { Party, PartyRule } from "./party-types";

// The people of one company list that a rule offers, with the posts that count for it in words: a list of directors says nothing of a chief executive's post, and only one that is for no post in
// particular says them all, and that they hold shares. A company cannot hold a director's or officer's post in the lists
// that are for people.
export function offeredParties(rule: PartyRule, source: "officers" | "shareholders", parties: readonly Party[]): Party[] {
  if (!rule.sources.includes(source)) return [];
  const isForPosts = rule.officerRoles.length > 0;
  const rolesFor = ({ roles, sources }: Party) =>
    isForPosts ? roles.filter((role) => rule.officerRoles.includes(role)) : [...(rule.sources.includes("officers") ? roles : []), ...(rule.sources.includes("shareholders") && sources.includes("shareholders") ? ["SHAREHOLDER"] : [])];
  const officersOnly = rule.sources.length === 1 && rule.sources[0] === "officers";
  return parties
    .filter((party) => source !== "officers" || rule.officerRoles.length === 0 || party.roles.some((role) => rule.officerRoles.includes(role)))
    .filter((party) => !officersOnly || !party.corporate)
    .map((party) => ({ ...party, roles: rolesFor(party).map(formatOfficerRole) }));
}
