import { describe, expect, it } from "vitest";
import { filingDestination } from "./filing-destination";

const linkedFolders = { "co-1": "Clients › ZZ UX TEST Company Pte Ltd" };

describe("filingDestination", () => {
  it("puts a company with a linked folder into its folder's crumbs, then Signed documents and the year", () => {
    expect(filingDestination({ companyId: "co-1", companyName: "ZZ UX TEST Company", linkedFolders, year: 2026 })).toEqual({
      company: "ZZ UX TEST Company",
      crumbs: ["Clients", "ZZ UX TEST Company Pte Ltd", "Signed documents", "2026"],
      linked: true,
    });
  });

  it("sends a company without a linked folder to Ad hoc signing, keeping the company name", () => {
    expect(filingDestination({ companyId: "co-2", companyName: "ZZ UX TEST Other", linkedFolders, year: 2026 })).toEqual({
      company: "ZZ UX TEST Other",
      crumbs: ["Ad hoc signing", "2026"],
      linked: false,
    });
  });

  it("sends an envelope with no company to Ad hoc signing with no company name", () => {
    expect(filingDestination({ companyId: null, companyName: "ZZ UX TEST Stray", linkedFolders, year: 2026 })).toEqual({
      company: null,
      crumbs: ["Ad hoc signing", "2026"],
      linked: false,
    });
  });

  it("gives no company name when the company id is set but its name is not known", () => {
    expect(filingDestination({ companyId: "co-2", companyName: null, linkedFolders, year: 2026 }).company).toBeNull();
  });
});
