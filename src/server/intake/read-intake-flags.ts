// Intake flags (for example "possible duplicate") are kept in Proposal.changes.flags.
export function readIntakeFlags(changes: unknown): string[] {
  const flags = (changes as { flags?: unknown } | null)?.flags;
  return Array.isArray(flags) ? flags.filter((flag): flag is string => typeof flag === "string") : [];
}
