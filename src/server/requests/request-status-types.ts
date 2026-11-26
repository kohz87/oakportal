// States as the database stores them (ClientRequestStatus and DocumentRequestItemStatus).
// There is no DRAFT or SENT value: a request is a draft while sentAt is null, and REQUEST_PENDING is its status until sent.
export type RequestStatus =
  | "REQUEST_PENDING"
  | "REQUEST_IN_PROGRESS"
  | "REQUEST_WAITING_CLIENT"
  | "REQUEST_RESOLVED"
  | "REQUEST_CANCELLED";

export type ItemStatus = "WAITING" | "UPLOADING" | "RECEIVED";
