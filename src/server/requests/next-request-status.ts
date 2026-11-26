import type { ItemStatus, RequestStatus } from "./request-status-types";

// The request status after its checklist changed. Cancelled requests stay cancelled.
// All items received resolves the request; some received moves an open request to in progress.
export function nextRequestStatus(current: RequestStatus, items: readonly ItemStatus[]): RequestStatus {
  if (current === "REQUEST_CANCELLED") return current;
  if (items.length > 0 && items.every((status) => status === "RECEIVED")) return "REQUEST_RESOLVED";
  const anyReceived = items.some((status) => status === "RECEIVED");
  if (anyReceived && (current === "REQUEST_PENDING" || current === "REQUEST_WAITING_CLIENT")) {
    return "REQUEST_IN_PROGRESS";
  }
  return current;
}
