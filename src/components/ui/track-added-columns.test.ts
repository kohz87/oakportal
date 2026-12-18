import { describe, expect, it } from "vitest";
import { trackAddedColumns } from "./track-added-columns";

describe("trackAddedColumns", () => {
  it("counts a column that appears after the first draw, until it is unticked", () => {
    const first = trackAddedColumns({ keys: "", added: [] }, "a b", true);
    expect(first.added).toEqual([]);
    const ticked = trackAddedColumns(first, "a b c", true);
    expect(ticked.added).toEqual(["c"]);
    expect(trackAddedColumns(ticked, "a c", true).added).toEqual(["c"]);
    expect(trackAddedColumns(ticked, "a b", true).added).toEqual([]);
  });
  it("does not count the saved choice read back after the first draw as ticks", () => {
    const restored = trackAddedColumns({ keys: "a b c", added: [] }, "a d e", false);
    expect(restored).toEqual({ keys: "a d e", added: [] });
  });
});
