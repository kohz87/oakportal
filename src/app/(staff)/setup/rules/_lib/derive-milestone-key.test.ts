import { describe, expect, it } from "vitest";
import { deriveMilestoneKey } from "./derive-milestone-key";

describe("deriveMilestoneKey", () => {
  it("makes a lower-case hyphen key from the milestone name, or 'due' when there is none", () => {
    expect(deriveMilestoneKey("First reminder")).toBe("first-reminder");
    expect(deriveMilestoneKey("2nd notice")).toBe("m-2nd-notice");
    expect(deriveMilestoneKey("")).toBe("due");
  });
});
