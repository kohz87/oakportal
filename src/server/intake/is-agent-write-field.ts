// Fields written by agents (task status and owner, deadline filing, officer changes, contact merges). They change records that
// matter, so they start undecided and a person must press Accept on each; they are never accepted in bulk.
const AGENT_WRITE_PREFIXES: readonly string[] = ["task.", "merge.", "officer.", "deadline."];

export function isAgentWriteField(fieldKey: string): boolean {
  return AGENT_WRITE_PREFIXES.some((prefix) => fieldKey.startsWith(prefix));
}
