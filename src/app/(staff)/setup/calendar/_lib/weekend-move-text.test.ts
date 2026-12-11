import { describe, expect, it } from "vitest";
import { weekendMoveText } from "./weekend-move-text";

describe("weekendMoveText", () => {
  it("says none will move when the count is 0", () => {
    expect(weekendMoveText(0)).toBe("No open deadlines will move.");
  });
  it("uses the singular for 1", () => {
    expect(weekendMoveText(1)).toBe("1 open deadline will move to a new date.");
  });
  it("groups thousands for larger counts", () => {
    expect(weekendMoveText(1200)).toBe("1,200 open deadlines will move to a new date.");
  });
});
