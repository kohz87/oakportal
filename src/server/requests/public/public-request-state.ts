export type PublicRequestState = "inactive" | "cancelled" | "done" | "open" | "expired";

export interface PublicStateInput {
  status: string;
  sent: boolean;
  allReceived: boolean;
  expired?: boolean;
}

// What the public page shows: cancelled wins, an unsent draft is not active, a request whose items are all in is
// done, and an open request past its expiry date is expired.
export function publicRequestState(input: PublicStateInput): PublicRequestState {
  if (input.status === "REQUEST_CANCELLED") return "cancelled";
  if (!input.sent) return "inactive";
  if (input.allReceived || input.status === "REQUEST_RESOLVED") return "done";
  if (input.expired) return "expired";
  return "open";
}
