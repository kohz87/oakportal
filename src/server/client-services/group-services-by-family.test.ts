import { describe, expect, it } from "vitest";
import { groupServicesByFamily, type FamilyServiceRow } from "./group-services-by-family";

const row = (id: string, familyName: string, companyName: string): FamilyServiceRow => ({
  id, companyId: "c" + id, companyName, uen: "U" + id, serviceName: "Svc " + id, familyName, status: "ACTIVE",
});

describe("groupServicesByFamily", () => {
  it("groups by family and orders by name", () => {
    const groups = groupServicesByFamily([row("1", "Tax", "Mei Ling Tan Studio"), row("2", "Accounting", "Kopi Lane Holdings"), row("3", "Tax", "Harbourline Logistics")]);
    expect(groups.map((g) => g.familyName)).toEqual(["Accounting", "Tax"]);
    expect(groups[1]!.services.map((s) => s.companyName)).toEqual(["Harbourline Logistics", "Mei Ling Tan Studio"]);
  });
});
