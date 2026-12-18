// Fields written by agents (task status and owner, deadline filing, officer changes, contact merges, document requests that
// email clients, billing, deletes, team members, workspace settings, backups, new companies, added services and envelope sends). They change records that matter or reach the public, so they start undecided and a person must press Accept on each; they are never accepted in bulk.
const AGENT_WRITE_PREFIXES: readonly string[] = ["task.", "merge.", "officer.", "deadline.", "vault.request.", "billing.", "delete.", "member.", "setting.", "backup.", "newCompany.", "service.", "envelope."];

// A new company read from a BizFile (fromBizfile) is the one exception: the person reviews it as a whole and creates it with one action.
export function isAgentWriteField(fieldKey: string, fromBizfile = false): boolean {
  if (fromBizfile && fieldKey.startsWith("newCompany.")) return false;
  return AGENT_WRITE_PREFIXES.some((prefix) => fieldKey.startsWith(prefix));
}
