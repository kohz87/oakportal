import { describe, expect, it } from "vitest";
import { groupMissingByCompany } from "./group-missing-by-company";

describe("groupMissingByCompany", () => {
  it("merges a company's drafts and skips complete ones", () => {
    const groups = groupMissingByCompany([
      { companyId: "c1", companyName: "Kopi Lane Holdings", missing: ["meeting.venue", "resolution.date"] },
      { companyId: "c1", companyName: "Kopi Lane Holdings", missing: ["meeting.venue"] },
      { companyId: "c2", companyName: "Harbourline Logistics", missing: [] },
      { companyId: "c3", companyName: "Mei Ling Tan Pte Ltd", missing: ["signatory"] },
    ]);
    expect(groups).toEqual([
      { companyId: "c1", companyName: "Kopi Lane Holdings", keys: ["meeting.venue", "resolution.date"] },
      { companyId: "c3", companyName: "Mei Ling Tan Pte Ltd", keys: ["signatory"] },
    ]);
  });
});
