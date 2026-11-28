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
  // Recipients of a sent request who were never emailed (a partly sent request); empty when all went out.
  unsentRecipientNames: string[];
  items: RequestItemSummary[];
}
