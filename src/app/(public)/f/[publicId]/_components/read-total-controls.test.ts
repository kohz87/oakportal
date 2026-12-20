import { describe, expect, it } from "vitest";
import { readTotalControls } from "./read-total-controls";
import { repeatTotalValues } from "./repeat-total-values";

describe("readTotalControls", () => {
  it("counts a control as disabled when its fieldset disables it, though its own flag is false", () => {
    const controls = readTotalControls([
      { name: "answer:shares#0", value: "60", disabled: false, matches: () => false },
      { name: "answer:shares#1", value: "40", disabled: false, matches: (selector) => selector === ":disabled" },
    ]);
    expect(controls.map((control) => control.disabled)).toEqual([false, true]);
    expect(repeatTotalValues(controls, "shares")).toEqual(["60"]);
  });
});
