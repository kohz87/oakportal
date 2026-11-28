import { NotFoundError } from "@/lib/errors";
import { nextRequestStatus } from "./next-request-status";
import type { ScopedTx as RequestTx } from "@/lib/db/scoped-types";

// Moves the request to the status its checklist now implies, and records who resolved it. Returns the new status.
export async function settleRequestAfterReceipt(
  tx: RequestTx,
  requestId: string,
  resolvedById: string | null,
): Promise<string> {
  const request = await tx.clientRequest.findFirst({ where: { id: requestId }, select: { status: true } });
  if (!request) throw new NotFoundError("Document request not found.");
  const items = await tx.documentRequestItem.findMany({ where: { requestId }, select: { status: true } });
  const next = nextRequestStatus(
    request.status,
    items.map((item) => item.status),
  );
  if (next !== request.status) {
    const resolved = next === "REQUEST_RESOLVED";
    await tx.clientRequest.update({
      where: { id: requestId },
      data: { status: next, ...(resolved ? { resolvedAt: new Date(), resolvedById } : {}) },
    });
  }
  return next;
}
