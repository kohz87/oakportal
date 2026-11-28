import { describe, expect, it } from "vitest";
import { groupCompaniesByRelationship } from "./group-companies-by-relationship";
import { relationshipLabel } from "./relationship-label";

describe("relationshipLabel", () => {
  it("writes plain English with a capital first letter", () => {
    expect(relationshipLabel("director")).toBe("Director");
    expect(relationshipLabel("SHARE_HOLDER")).toBe("Share holder");
    expect(relationshipLabel("")).toBe("Contact");
  });
});

describe("groupCompaniesByRelationship", () => {
  it("groups company names under each relationship in first-seen order", () => {
    const groups = groupCompaniesByRelationship([
      { companyId: "a", name: "Harbourline Logistics", relationships: ["director"] },
      { companyId: "b", name: "Kopi Lane Holdings", relationships: ["Director", "shareholder"] },
    ]);
    expect(groups.map((g) => g.label)).toEqual(["Director", "Shareholder"]);
    expect(groups[0]?.companies.map((c) => c.name)).toEqual(["Harbourline Logistics", "Kopi Lane Holdings"]);
    expect(groups[1]?.companies.map((c) => c.name)).toEqual(["Kopi Lane Holdings"]);
  });
  it("files a company with no relationship under Contact", () => {
    expect(groupCompaniesByRelationship([{ companyId: "a", name: "X", relationships: [] }])[0]?.label).toBe("Contact");
  });
  it("returns nothing for no companies", () => {
    expect(groupCompaniesByRelationship([])).toEqual([]);
  });
});
