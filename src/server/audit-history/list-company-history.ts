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
import { loadCompanyCommunicationIds } from "./load-company-communication-ids";
import { loadCompanyResourceIds } from "./load-company-resource-ids";
import { listCompanyHistorySchema } from "./schemas";

// What the history shows of a call, meeting or note: that it was logged, edited or removed. Nothing else on the resource.
const COMMUNICATION_ACTIONS = ["COMMUNICATION_LOGGED", "COMMUNICATION_UPDATED", "COMMUNICATION_REMOVED"];

export type ListCompanyHistoryInput = z.input<typeof listCompanyHistorySchema>;

// A company's full history, newest first, one page at a time: its own audit rows, plus the audit rows of its vault
// documents and e-signing envelopes (matched by resource id), and the entries for logging, editing and removing its calls, meetings
// and notes (only for someone who may read communication or audit), merged by time. Needs audit read or companies read.
// The kind filter is ANDed with the sources: spreading it beside OR would let a kind's own OR replace the company filter.
export async function listCompanyHistory(ctx: Ctx, input: ListCompanyHistoryInput) {
  const data = parseOrThrow(listCompanyHistorySchema, input);
  const allowed = (await hasPermission(ctx, "audit", "read")) || (await hasPermission(ctx, "companies", "read"));
  if (!allowed) throw new PermissionError("You do not have permission to read the history of companies.");
  const { documentIds, envelopeIds } = await loadCompanyResourceIds(ctx, data.companyId);
  const communicationIds = await loadCompanyCommunicationIds(ctx, data.companyId);
  const sources: Prisma.AuditLogWhereInput[] = [{ resource: "companies", resourceId: data.companyId }];
  // Calls, meetings and notes: the logged, edited and removed entries of the ones still there, and (for ones logged or removed) found
  // through the company id kept in the entry. Only those three actions: nothing of the notes is in them.
  if (communicationIds !== null) {
    const action = { in: COMMUNICATION_ACTIONS };
    sources.push({ resource: "communication", action, resourceId: { in: communicationIds } });
    sources.push({ resource: "communication", action, OR: [{ after: { path: ["companyId"], equals: data.companyId } }, { before: { path: ["companyId"], equals: data.companyId } }] });
  }
  if (documentIds.length > 0) sources.push({ resource: "vault", resourceId: { in: documentIds } });
  if (envelopeIds.length > 0) sources.push({ resource: "esigning", resourceId: { in: envelopeIds } });
  const where: Prisma.AuditLogWhereInput = { AND: [{ OR: sources }, ...(data.kind ? [auditKindWhere(data.kind)] : [])] };
  const scoped = getScopedDb(ctx);
  const [rows, total] = await Promise.all([
    scoped.auditLog.findMany({
      where,
      orderBy: auditOrderBy(data.sort),
      skip: (data.page - 1) * data.limit,
      take: data.limit,
      select: { id: true, at: true, actorType: true, actorName: true, channel: true, action: true, summary: true },
    }),
    data.withTotal ? scoped.auditLog.count({ where }) : null,
  ]);
  return { rows: rows.map((row) => ({ ...maskAuditRow(row), kind: classifyAuditKind(row) })), total };
}
