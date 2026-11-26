// Intake flags for a response, stored in Proposal.changes as { flags: string[] } (the intake inbox reads plain strings).
export function buildProposalFlags(input: { possibleDuplicate: boolean; newCompany: boolean }): string[] {
  const flags: string[] = [];
  if (input.possibleDuplicate) flags.push("An existing contact in this workspace has the same ID number.");
  if (input.newCompany) flags.push("Not linked to a company yet.");
  return flags;
}
