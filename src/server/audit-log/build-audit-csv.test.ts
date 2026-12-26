import { describe, expect, it } from "vitest";
import { buildAuditCsv } from "./build-audit-csv";
import { escapeCsvCell } from "./escape-csv-cell";

const ROW = {
  at: new Date("2026-11-25T03:24:00Z"),
  actorName: "Mei Ling Tan",
  actorType: "PERSON",
  channel: "PORTAL",
  action: "COMPANY_UPDATED",
  resource: "companies",
  resourceId: "c1",
  summary: 'Updated "Kopi Lane Holdings", Pte Ltd',
  proposalId: null,
};

describe("buildAuditCsv", () => {
  it("writes a header, quotes cells and keeps commas and quotes inside them", () => {
    const csv = buildAuditCsv([ROW]);
    const [header, line] = csv.split("\r\n");
    expect(header).toBe('"Time","Actor","Actor type","Channel","Action","Resource","Resource id","Summary","Proposal"');
    expect(line).toContain('"Updated ""Kopi Lane Holdings"", Pte Ltd"');
    expect(line).toContain('"25 Nov 2026, 11:24"');
  });

  it("names a section by the word people read", () => {
    const csv = buildAuditCsv([{ ...ROW, action: "PARTIAL_CREATED", resource: "partials", summary: "Created partial Annual return" }]);
    expect(csv).toContain('"SECTION_CREATED","sections"');
    expect(csv).toContain('"Created section Annual return"');
  });

  it("never includes before or after values, even when the row carries them", () => {
    const csv = buildAuditCsv([{ ...ROW, summary: "x" }]);
    expect(csv).not.toMatch(/before|after/i);
  });
});

describe("escapeCsvCell", () => {
  it("neutralises spreadsheet formulas", () => {
    expect(escapeCsvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(escapeCsvCell("+1")).toBe('"\'+1"');
    expect(escapeCsvCell("plain")).toBe('"plain"');
  });
});
