import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";

// The made-up agreement the preview of an engagement letter prints: two companies, a service with one charge named like it, and one with two charges.
export const SAMPLE_AGREEMENT: OakDocAgreement = {
  entities: [
    { id: "first", name: "First Company Pte. Ltd.", uen: "202600001A" },
    { id: "second", name: "Second Company Pte. Ltd.", uen: "202600002B" },
  ],
  services: [
    {
      id: "one",
      name: "Corporate secretarial",
      html: "<h2>Corporate secretarial</h2><p>The scope of work of the service stands here.</p>",
      fees: [
        { entityId: "first", description: "Corporate secretarial", amountText: "S$600.00 per year", wholeAmountText: "S$600 per year" },
        { entityId: "second", description: "Corporate secretarial", amountText: "S$600.00 per year", wholeAmountText: "S$600 per year" },
      ],
    },
    {
      id: "two",
      name: "Bookkeeping",
      html: "<h2>Bookkeeping</h2><p>The scope of work of the service stands here.</p>",
      fees: [
        { entityId: "first", description: "Monthly accounts", amountText: "S$250.50 per month", wholeAmountText: "S$250.50 per month" },
        { entityId: "first", description: "Setting up", amountText: "S$300.00 once", wholeAmountText: "S$300 once" },
      ],
    },
  ],
};
