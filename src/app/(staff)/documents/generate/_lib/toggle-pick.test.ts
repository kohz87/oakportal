import { describe, expect, it } from "vitest";
import { togglePick } from "./toggle-pick";

describe("togglePick", () => {
  it("adds to the list shown and removes again, however the person came into it", () => {
    expect(togglePick(["officer:o1"], "contact:c1", false)).toEqual(["officer:o1", "contact:c1"]);
    expect(togglePick(["officer:o1", "added:contact:c1"], "contact:c1", false)).toEqual(["officer:o1"]);
  });

  it("replaces a single pick, and takes it out when it is chosen again", () => {
    expect(togglePick(["contact:c1"], "contact:c2", true)).toEqual(["contact:c2"]);
    expect(togglePick(["contact:c1"], "contact:c1", true)).toEqual([]);
  });
});
