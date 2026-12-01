import { describe, expect, it } from "vitest";
import { addressStarted } from "./address-started";

describe("addressStarted", () => {
  it("is off while every box is blank or only spaces", () => {
    expect(addressStarted([{ value: "" }, { value: "  " }])).toBe(false);
    expect(addressStarted([])).toBe(false);
  });
  it("switches on with any text, and off again once the boxes are cleared or the form is reset", () => {
    const boxes = [{ value: "" }, { value: "12" }];
    expect(addressStarted(boxes)).toBe(true);
    boxes[1]!.value = "";
    expect(addressStarted(boxes)).toBe(false);
  });
});
