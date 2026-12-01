import type { z } from "zod";
import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { Prisma } from "@/generated/prisma/client";
import { auditOrderBy } from "../audit-log/audit-order-by";
import { maskAuditRow } from "../audit-log/mask-audit-row";
import { classifyAuditKind } from "./classify-audit-kind";
import { auditKindWhere } from "./audit-kind-where";
import { loadCompanyResourceIds } from "./load-company-resource-ids";
import { listCompanyHistorySchema } from "./schemas";

export type ListCompanyHistoryInput = z.input<typeof listCompanyHistorySchema>;

// A company's full history, newest first, one page at a time: its own audit rows, plus the audit rows of its vault
// documents and e-signing envelopes (matched by resource id), merged by time. Needs audit read or companies read.
// The kind filter is ANDed with the sources: spreading it beside OR would let a kind's own OR replace the company filter.
export async function listCompanyHistory(ctx: Ctx, input: ListCompanyHistoryInput) {
  const data = parseOrThrow(listCompanyHistorySchema, input);
  const allowed = (await hasPermission(ctx, "audit", "read")) || (await hasPermission(ctx, "companies", "read"));
  if (!allowed) throw new PermissionError("You do not have permission to read the history of companies.");
  const { documentIds, envelopeIds } = await loadCompanyResourceIds(ctx, data.companyId);
  const sources: Prisma.AuditLogWhereInput[] = [{ resource: "companies", resourceId: data.companyId }];
  if (documentIds.length > 0) sources.push({ resource: "vault", resourceId: { in: documentIds } });
  if (envelopeIds.length > 0) sources.push({ resource: "esigning", resourceId: { in: envelopeIds } });
  const rows = await getScopedDb(ctx).auditLog.findMany({
    where: { AND: [{ OR: sources }, ...(data.kind ? [auditKindWhere(data.kind)] : [])] },
    orderBy: auditOrderBy(data.sort),
    skip: (data.page - 1) * data.limit,
    take: data.limit + 1,
    select: { id: true, at: true, actorType: true, actorName: true, channel: true, action: true, summary: true },
  });
  const page = rows.slice(0, data.limit);
  return { rows: page.map((row) => ({ ...maskAuditRow(row), kind: classifyAuditKind(row) })), hasMore: rows.length > data.limit };
}
