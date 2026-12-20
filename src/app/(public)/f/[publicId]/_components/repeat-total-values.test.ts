import { describe, expect, it } from "vitest";
import { repeatTotalValues } from "./repeat-total-values";

describe("repeatTotalValues", () => {
  it("reads the total question's controls by entry and leaves out a disabled one (an entry a rule hides)", () => {
    const controls = [
      { name: "answer:shares#0", value: "60", disabled: false },
      { name: "answer:shares#1", value: "40", disabled: true },
      { name: "answer:shares#2", value: "10", disabled: false },
      { name: "answer:other#0", value: "99", disabled: false },
    ];
    expect(repeatTotalValues(controls, "shares")).toEqual(["60", null, "10"]);
  });
});
