import type { PublicRequestState } from "./public-request-state";

export interface PublicRequestItem {
  id: string;
  title: string;
  received: boolean;
}

// Everything the public page may show: the company name, the message, the checklist and the due date. No staff names.
export interface PublicRequestView {
  state: PublicRequestState;
  companyName: string;
  message: string | null;
  dueDate: Date | null;
  items: PublicRequestItem[];
  receivedCount: number;
  totalCount: number;
}
