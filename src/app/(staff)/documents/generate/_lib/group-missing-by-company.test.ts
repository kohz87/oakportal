import { describe, expect, it } from "vitest";
import { groupMissingByCompany } from "./group-missing-by-company";

const field = (key: string, label = key) => ({ key, label });

describe("groupMissingByCompany", () => {
  it("merges a company's drafts and skips complete ones", () => {
    const groups = groupMissingByCompany([
      { companyId: "c1", companyName: "Kopi Lane Holdings", missing: [field("meeting.venue", "Venue"), field("resolution.date")] },
      { companyId: "c1", companyName: "Kopi Lane Holdings", missing: [field("meeting.venue", "Place")] },
      { companyId: "c2", companyName: "Harbourline Logistics", missing: [] },
      { companyId: "c3", companyName: "Mei Ling Tan Pte Ltd", missing: [field("signatory")] },
    ]);
    expect(groups).toEqual([
      { companyId: "c1", companyName: "Kopi Lane Holdings", missing: [field("meeting.venue", "Venue"), field("resolution.date")] },
      { companyId: "c3", companyName: "Mei Ling Tan Pte Ltd", missing: [field("signatory")] },
    ]);
  });
});
