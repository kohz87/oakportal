import { describe, expect, it } from "vitest";
import { toQueueRow, type VaultListRow } from "./to-queue-row";

const base: VaultListRow = {
  id: "d1",
  fileName: "Tenancy agreement 2024.pdf",
  originalFileName: "Tenancy agreement 2024.pdf",
  documentType: "PDF",
  category: "CONTRACTS",
  subCategory: null,
  companyId: "c1",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  uploadedByName: null,
  createdAt: new Date("2026-11-25T03:00:00Z"),
  pipelineStatus: "EXTRACTION_DONE",
  duplicateStatus: "NONE",
  pageCount: 3,
  financialStatus: null,
  vendorName: null,
  documentNumber: null,
  documentDate: null,
  currency: null,
  totalCents: null,
} as VaultListRow;

describe("toQueueRow", () => {
  it("shows the review state, the category words and the upload date in Singapore time", () => {
    const row = toQueueRow(base);
    expect(row).toMatchObject({ statusLabel: "Pending review", statusTone: "amber", category: "Contracts", pages: "3", duplicate: false });
    expect(row.subCategory).toBe("Not set");
    expect(row.uploaded).toBe("25 Nov 2026");
  });

  it("keeps the full company name for the tooltip next to the short one", () => {
    expect(toQueueRow(base)).toMatchObject({ companyName: "Kopi Lane Holdings", companyFullName: "Kopi Lane Holdings Pte. Ltd." });
    expect(toQueueRow({ ...base, companyName: null })).toMatchObject({ companyName: "No company", companyFullName: "" });
  });

  it("shows a readable name for a file that is only a code, and keeps a normal name", () => {
    expect(toQueueRow(base).displayName).toBe("Tenancy agreement 2024.pdf");
    const coded = toQueueRow({ ...base, fileName: "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf", originalFileName: "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf" });
    expect(coded.displayName).toBe("Contracts · Kopi Lane Holdings · 25 Nov 2026");
    const renamed = toQueueRow({ ...base, fileName: "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf", originalFileName: "Signed lease.pdf" });
    expect(renamed.displayName).toBe("Signed lease.pdf");
    expect(coded.fileName).toBe("39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf");
  });

  it("carries the financial review state for the list pill", () => {
    expect(toQueueRow(base).financialStatus).toBeNull();
    expect(toQueueRow({ ...base, financialStatus: "APPROVED" }).financialStatus).toBe("APPROVED");
    expect(toQueueRow({ ...base, financialStatus: "APPROVED" })).toMatchObject({ statusLabel: "Approved", statusTone: "green" });
  });

  it("shows the extracted vendor, number, date and amount, or a dash", () => {
    expect(toQueueRow(base)).toMatchObject({ vendor: "—", amount: "—", documentNumber: "—", documentDate: "—" });
    const row = toQueueRow({ ...base, vendorName: "Harbourline Logistics", documentNumber: "INV-204", documentDate: new Date("2026-11-12T00:00:00Z"), currency: "SGD", totalCents: 120000 });
    expect(row).toMatchObject({ vendor: "Harbourline Logistics", documentNumber: "INV-204", documentDate: "12 Nov 2026", amount: "S$1,200.00" });
  });

  it("flags a suspected duplicate and shows no company or page count when there are none", () => {
    const row = toQueueRow({ ...base, duplicateStatus: "SUSPECTED", companyName: null, pageCount: null, pipelineStatus: "FAILED_PERMANENT" });
    expect(row).toMatchObject({ duplicate: true, companyName: "No company", pages: "—", statusLabel: "Failed", statusTone: "red" });
  });
});
