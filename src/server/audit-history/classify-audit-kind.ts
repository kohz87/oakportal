import { AGENT_CHANNELS, DOCS_ACTION_PREFIXES, SIGN_ACTION_PREFIXES, type AuditKind } from "./audit-kind-rules";

type AuditRowForKind = { actorType: string; channel: string; action: string };

// Same precedence as auditKindWhere: agent, then sign, then docs, then change.
export function classifyAuditKind(row: AuditRowForKind): AuditKind {
  const isAgent = row.actorType === "AGENT" || (AGENT_CHANNELS as readonly string[]).includes(row.channel);
  if (isAgent) return "agent";
  if (SIGN_ACTION_PREFIXES.some((p) => row.action.startsWith(p))) return "sign";
  if (DOCS_ACTION_PREFIXES.some((p) => row.action.startsWith(p))) return "docs";
  return "change";
}
