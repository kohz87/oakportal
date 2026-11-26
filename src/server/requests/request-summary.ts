import type { ItemStatus, RequestStatus } from "./request-status-types";

export interface RequestItemSummary {
  id: string;
  title: string;
  status: ItemStatus;
  fulfilledByName: string | null;
}

export interface RequestSummary {
  id: string;
  title: string;
  status: RequestStatus;
  sentAt: Date | null;
  dueDate: Date | null;
  recipientNames: string[];
  items: RequestItemSummary[];
}
