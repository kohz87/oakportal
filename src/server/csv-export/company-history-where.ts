import type { Prisma } from "@/generated/prisma/client";
import type { AuditKind } from "../audit-history/audit-kind-rules";
import { auditKindWhere } from "../audit-history/audit-kind-where";

// The company history filter (the same sources as the tab): its own rows, its documents and its envelopes, ANDed with the kind.
export function companyHistoryWhere(
  companyId: string,
  documentIds: readonly string[],
  envelopeIds: readonly string[],
  kind: AuditKind | undefined,
): Prisma.AuditLogWhereInput {
  const sources: Prisma.AuditLogWhereInput[] = [{ resource: "companies", resourceId: companyId }];
  if (documentIds.length > 0) sources.push({ resource: "vault", resourceId: { in: [...documentIds] } });
  if (envelopeIds.length > 0) sources.push({ resource: "esigning", resourceId: { in: [...envelopeIds] } });
  return { AND: [{ OR: sources }, ...(kind ? [auditKindWhere(kind)] : [])] };
}
