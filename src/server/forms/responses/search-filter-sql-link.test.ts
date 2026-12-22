import { describe, expect, it } from "vitest";
import { searchFilterSql } from "./search-filter-sql";

// Searching by company name must find the same company the list shows: the response's own, else the intake item's (NF13).
describe("searchFilterSql and the company a response shows", () => {
  it("looks at the response's own company, else the intake item's, unless that one was removed", () => {
    const sql = searchFilterSql("ZZ", null, true, false)!.sql;
    expect(sql).toContain('COALESCE(s."companyId"');
    expect(sql).toContain('FROM "Proposal"');
    expect(sql).toContain("'removedLinks'->>'company'");
  });

  it("does not read company names for someone who may not view companies", () => {
    expect(searchFilterSql("ZZ", null, false, false)!.sql).not.toContain('"Company"');
  });

  it("reads the linked contact's name and emails only for someone who may view contacts", () => {
    const sql = searchFilterSql("ZZ", null, true, true)!.sql;
    expect(sql).toContain('"Contact"');
    expect(sql).toContain('"ContactDetail"');
    expect(sql).toContain('FROM "ContactFormLink"');
    expect(searchFilterSql("ZZ", null, true, false)!.sql).not.toContain('"Contact');
  });
});
