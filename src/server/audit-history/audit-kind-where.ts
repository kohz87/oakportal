import type { Prisma } from "@/generated/prisma/client";
import { AGENT_CHANNELS, DOCS_ACTION_PREFIXES, SIGN_ACTION_PREFIXES, type AuditKind } from "./audit-kind-rules";

const agentWhere: Prisma.AuditLogWhereInput = {
  OR: [{ actorType: "AGENT" }, { channel: { in: [...AGENT_CHANNELS] } }],
};

const signWhere: Prisma.AuditLogWhereInput = {
  AND: [
    { OR: SIGN_ACTION_PREFIXES.map((p) => ({ action: { startsWith: p } })) },
    { NOT: agentWhere },
  ],
};

const docsWhere: Prisma.AuditLogWhereInput = {
  AND: [
    { OR: DOCS_ACTION_PREFIXES.map((p) => ({ action: { startsWith: p } })) },
    { NOT: agentWhere },
    { NOT: signWhere },
  ],
};

const changeWhere: Prisma.AuditLogWhereInput = {
  NOT: { OR: [agentWhere, signWhere, docsWhere] },
};

const KIND_WHERE: Record<AuditKind, Prisma.AuditLogWhereInput> = {
  agent: agentWhere,
  sign: signWhere,
  docs: docsWhere,
  change: changeWhere,
};

// Prisma filter for one history kind. Kinds are exclusive, so each row falls in exactly one.
export function auditKindWhere(kind: AuditKind): Prisma.AuditLogWhereInput {
  return KIND_WHERE[kind];
}
