import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { RequestSummary } from "./request-summary";

// Requests with their recipients and checklist, newest first. The caller checks the permission.
export async function loadRequestSummaries(
  ctx: Ctx,
  where: { companyId?: string; requestId?: string },
): Promise<RequestSummary[]> {
  const scoped = getScopedDb(ctx);
  const requests = await scoped.clientRequest.findMany({
    where: {
      ...(where.companyId ? { companyId: where.companyId } : {}),
      ...(where.requestId ? { id: where.requestId } : {}),
    },
    select: { id: true, title: true, status: true, sentAt: true, dueDate: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const ids = requests.map((request) => request.id);
  if (ids.length === 0) return [];
  const [recipients, items] = await Promise.all([
    scoped.documentRequestRecipient.findMany({
      where: { requestId: { in: ids } },
      select: { requestId: true, name: true, notifiedAt: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.documentRequestItem.findMany({
      where: { requestId: { in: ids } },
      select: { id: true, requestId: true, title: true, status: true, fulfilledByName: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);
  return requests.map((request) => ({
    id: request.id,
    title: request.title,
    status: request.status,
    sentAt: request.sentAt,
    dueDate: request.dueDate,
    recipientNames: recipients.filter((row) => row.requestId === request.id).map((row) => row.name),
    unsentRecipientNames: request.sentAt
      ? recipients.filter((row) => row.requestId === request.id && row.notifiedAt === null).map((row) => row.name)
      : [],
    items: items
      .filter((row) => row.requestId === request.id)
      .map((row) => ({
        id: row.id,
        title: row.title,
        status: row.status,
        fulfilledByName: row.fulfilledByName,
      })),
  }));
}
