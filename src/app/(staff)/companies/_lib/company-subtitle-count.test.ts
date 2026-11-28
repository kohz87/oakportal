import { describe, expect, it } from "vitest";
import { companySubtitleCount } from "./company-subtitle-count";

describe("companySubtitleCount", () => {
  it("shows the match count while searching and the total otherwise", () => {
    expect(companySubtitleCount(0, "zzzz")).toBe("0 matches for “zzzz”");
    expect(companySubtitleCount(1, "kopi")).toBe("1 match for “kopi”");
    expect(companySubtitleCount(61, "")).toBe("61 companies");
    expect(companySubtitleCount(1, "")).toBe("1 company");
  });
});
