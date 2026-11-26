export type ExtraDocumentSeed = {
  fileName: string;
  category: "TREASURY" | "CORPORATE_SECRETARIAL" | "CONTRACTS" | "TAX_COMPLIANCE";
  heading: string;
  // Each entry becomes a page.
  pages: readonly (readonly string[])[];
};

// Made-up scanned-style documents filed to each seeded company, so the vault has more than generated letters.
export const EXTRA_DOCUMENTS: readonly ExtraDocumentSeed[] = [
  {
    fileName: "Bank statement October 2026.pdf",
    category: "TREASURY",
    heading: "Statement of account, October 2026",
    pages: [
      ["Opening balance: S$48,210.40", "03 Oct  Supplier payment  -S$3,120.00", "09 Oct  Customer receipt  +S$7,450.00", "17 Oct  Payroll  -S$12,880.00"],
      ["24 Oct  GST payment  -S$2,306.15", "31 Oct  Interest  +S$14.62", "Closing balance: S$37,368.87"],
    ],
  },
  {
    fileName: "Board minutes 2025.pdf",
    category: "CORPORATE_SECRETARIAL",
    heading: "Minutes of the board meeting held on 14 November 2025",
    pages: [
      ["Present: all directors. Apologies: none.", "The board noted the management accounts to 30 September 2025.", "The board approved the budget for the next financial year."],
      ["Any other business: the registered office will stay as it is.", "There being no further business, the chair closed the meeting."],
    ],
  },
  {
    fileName: "Service agreement.pdf",
    category: "CONTRACTS",
    heading: "Service agreement for logistics support",
    pages: [
      ["1. Services. The supplier provides the services listed in the schedule.", "2. Term. This agreement runs for twelve months from its date."],
      ["3. Fees. Fees are invoiced monthly and due in thirty days.", "4. Governing law. The laws of Singapore apply."],
    ],
  },
  {
    fileName: "GST return acknowledgement.pdf",
    category: "TAX_COMPLIANCE",
    heading: "GST return acknowledgement",
    pages: [["Filing period: 1 July 2026 to 30 September 2026", "Status: received", "Reference: MADE-UP-0001"]],
  },
];
