import type { ProposalLinePart } from "./proposal-line";

// The company's name when a proposal is about a company this person may see. Null for a contact, a team member, or a company that is
// gone or not theirs to see.
export function aboutCompanyName(about: ProposalLinePart | null | undefined): string | null {
  return about?.href?.startsWith("/companies/") ? about.text : null;
}
