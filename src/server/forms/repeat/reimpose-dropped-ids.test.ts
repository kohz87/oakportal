import { describe, expect, it } from "vitest";
import { reimposeDroppedIds } from "./reimpose-dropped-ids";

const marker = { masked: "Saved ID dropped, asked again", cleared: true };

describe("reimposeDroppedIds", () => {
  it("keeps a dropped slot marked when it came back blank, and lets a typed ID win", () => {
    const typed = { masked: "S****67D", encrypted: "abc" };
    expect(reimposeDroppedIds({ nric: ["", typed] }, { nric: [marker, marker] }, { nric: 2 })).toEqual({ nric: [marker, typed] });
  });
  it("leaves other answers alone and does not change its input", () => {
    const stored = { name: ["A"] };
    expect(reimposeDroppedIds(stored, { nric: [marker] }, { nric: 1 })).toEqual({ name: ["A"], nric: [marker] });
    expect(stored).toEqual({ name: ["A"] });
  });
  it("never keeps more slots than there are people", () => {
    expect(reimposeDroppedIds({ nric: ["", ""] }, { nric: [marker, marker, marker] }, { nric: 2 })).toEqual({ nric: [marker, marker] });
  });
});
