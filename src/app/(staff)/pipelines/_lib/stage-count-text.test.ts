import { describe, expect, it } from "vitest";
import { stageCountText } from "./stage-count-text";

describe("stageCountText", () => {
  it("uses the singular for one", () => {
    expect(stageCountText(1)).toBe("1 stage");
  });
  it("uses the plural for none and for several", () => {
    expect(stageCountText(0)).toBe("0 stages");
    expect(stageCountText(2)).toBe("2 stages");
  });
});
