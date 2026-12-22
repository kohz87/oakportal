import { describe, expect, it } from "vitest";
import { readOptionLines } from "./read-option-lines";

describe("readOptionLines", () => {
  it("keeps the value behind a line nobody changed, and takes a new or changed line as typed", () => {
    const shown = [{ value: "a", label: "First" }, { value: "b", label: "Second" }, { value: "Hall", label: "Hall" }];
    expect(readOptionLines(" First \n\nSecond one\nHall\nNew", shown)).toEqual([{ value: "a", label: "First" }, "Second one", "Hall", "New"]);
  });
});
