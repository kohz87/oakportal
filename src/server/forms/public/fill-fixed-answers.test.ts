import { describe, expect, it } from "vitest";
import { fillFixedAnswers } from "./fill-fixed-answers";

describe("fillFixedAnswers", () => {
  it("gives an entry added since the last save the default, keeping the saved slots", () => {
    expect(fillFixedAnswers({ fixed: ["Ordinary", "Ordinary"] }, { name: ["A", "B"], fixed: ["Own"] })).toEqual({ name: ["A", "B"], fixed: ["Own", "Ordinary"] });
  });
  it("gives a blank saved slot or answer its default and keeps a real one", () => {
    expect(fillFixedAnswers({ fixed: ["D", "D"], lone: "L" }, { fixed: ["", "Own"], lone: "" })).toEqual({ fixed: ["D", "Own"], lone: "L" });
    expect(fillFixedAnswers({ lone: "L" }, { lone: "Kept" })).toEqual({ lone: "Kept" });
  });
  it("does not change its inputs", () => {
    const draft = { fixed: ["Own"] };
    fillFixedAnswers({ fixed: ["D", "D"] }, draft);
    expect(draft).toEqual({ fixed: ["Own"] });
  });
});
