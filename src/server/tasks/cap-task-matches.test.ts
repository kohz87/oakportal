import { describe, expect, it } from "vitest";
import { capTaskMatches } from "./cap-task-matches";

describe("capTaskMatches", () => {
  it("keeps a list at or under the cap", () => {
    expect(capTaskMatches([1, 2, 3], 3)).toEqual({ rows: [1, 2, 3], capped: false });
    expect(capTaskMatches([], 3)).toEqual({ rows: [], capped: false });
  });

  it("cuts a longer list to the cap and says so", () => {
    expect(capTaskMatches([1, 2, 3, 4], 3)).toEqual({ rows: [1, 2, 3], capped: true });
  });
});
