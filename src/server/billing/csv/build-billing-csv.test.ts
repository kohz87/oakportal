import { describe, expect, it } from "vitest";
import { buildBillingCsv, type BillingCsvRow } from "./build-billing-csv";
import { csvCell } from "./csv-cell";

const row: BillingCsvRow = {
  company: "Kopi Lane Holdings Pte. Ltd.",
  service: "Corporate Secretarial Services",
  feeLine: "Annual fee, Jul to Jun",
  period: "2026",
  expectedDate: "1 Apr 2026",
  amount: "220.00",
  currency: "SGD",
  status: "Billed",
  statusCode: "BILLED",
  billedDate: "2 Apr 2026",
  invoiceReference: 'INV "2026"',
};

describe("buildBillingCsv", () => {
  it("writes a header and one line per row, quoting cells that need it", () => {
    const text = buildBillingCsv([row]);
    const lines = text.trimEnd().split("\r\n");
    expect(lines[0]).toBe("Company,Service,Fee line,Period,Expected date,Amount,Currency,Status,Status code,Billed date,Invoice reference");
    expect(lines[1]).toContain('"Annual fee, Jul to Jun"');
    expect(lines[1]).toContain('"INV ""2026"""');
  });

  it("guards cells that start with a spreadsheet formula character", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell(null)).toBe("");
  });
});
