// Fields written by agents (task status and owner, deadline filing, officer changes, contact merges, document requests that
// email clients, billing, deletes, team members, workspace settings, backups, new companies, added services and envelope sends). They change records that matter or reach the public, so they start undecided and a person must press Accept on each; they are never accepted in bulk.
const AGENT_WRITE_PREFIXES: readonly string[] = ["task.", "merge.", "officer.", "deadline.", "vault.request.", "billing.", "delete.", "member.", "setting.", "backup.", "newCompany.", "service.", "envelope."];

export function isAgentWriteField(fieldKey: string): boolean {
  return AGENT_WRITE_PREFIXES.some((prefix) => fieldKey.startsWith(prefix));
}
