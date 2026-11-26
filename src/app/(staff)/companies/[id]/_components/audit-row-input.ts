import type { AuditKind } from "@/server/audit-history/audit-kind-rules";

// One row from listAuditForCompany, with the fields the history table reads.
export type AuditRowInput = {
  id: string;
  at: Date;
  action: string;
  kind: AuditKind;
  summary: string;
  actorName: string;
  channel: string;
};
