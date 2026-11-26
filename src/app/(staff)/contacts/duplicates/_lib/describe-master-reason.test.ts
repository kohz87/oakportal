import { describe, expect, it } from "vitest";
import { describeMasterReason } from "./describe-master-reason";

describe("describeMasterReason", () => {
  it("names the link counts", () => {
    expect(describeMasterReason("MORE_LINKS", 3, 1)).toBe("It has more company links (3 against 1).");
  });

  it("explains an age tie-break", () => {
    expect(describeMasterReason("OLDER", 1, 1)).toBe("Both have 1 company link, and it is the older record.");
  });

  it("explains a full tie", () => {
    expect(describeMasterReason("ID_ORDER", 0, 0)).toContain("first listed");
  });
});
