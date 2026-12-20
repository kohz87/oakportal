// What a receipt token may be used for: "page" for the confirmation page's download and copy (30 minutes), "mail" for the link in the copy
// email (7 days). A token of one scope is refused where the other is needed.
export type ReceiptScope = "page" | "mail";

export const RECEIPT_TTL_MS = { page: 30 * 60 * 1000, mail: 7 * 24 * 60 * 60 * 1000 } as const;
