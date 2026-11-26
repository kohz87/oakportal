import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { isRequestExpired } from "../is-request-expired";
import { summarizeRequestItems } from "../summarize-request-items";
import type { PublicRequestView } from "./public-request-view";
import { publicRequestState } from "./public-request-state";

// The public view of the request a client-link ctx points at. Reads only through that ctx's workspace and request.
export async function loadPublicRequest(ctx: Ctx): Promise<PublicRequestView> {
  if (ctx.channel !== "client-link" || !ctx.linkId) throw new PermissionError("This link is not active.");
  const requestId = ctx.linkId;
  const scoped = getScopedDb(ctx);
  const request = await scoped.clientRequest.findFirst({
    where: { id: requestId },
    select: { companyId: true, message: true, dueDate: true, status: true, sentAt: true, expiresAt: true },
  });
  if (!request) {
    return { state: "inactive", companyName: "", message: null, dueDate: null, items: [], receivedCount: 0, totalCount: 0 };
  }
  const [company, items] = await Promise.all([
    scoped.company.findFirst({ where: { id: request.companyId }, select: { name: true } }),
    scoped.documentRequestItem.findMany({
      where: { requestId },
      select: { id: true, title: true, status: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);
  const progress = summarizeRequestItems(items.map((item) => item.status));
  const state = publicRequestState({
    status: request.status,
    sent: request.sentAt !== null,
    allReceived: progress.total > 0 && progress.received === progress.total,
    expired: isRequestExpired(request.expiresAt, new Date()),
  });
  return {
    state,
    companyName: company?.name ?? "",
    message: request.message,
    dueDate: request.dueDate,
    items: items.map((item) => ({ id: item.id, title: item.title, received: item.status === "RECEIVED" })),
    receivedCount: progress.received,
    totalCount: progress.total,
  };
}
