import { describe, expect, it } from "vitest";
import { readFirstFyeYear } from "./read-first-fye-year";

function form(typed: string, original: string): FormData {
  const data = new FormData();
  data.set("firstFyeYear", typed);
  data.set("firstFyeYearOriginal", original);
  return data;
}

describe("readFirstFyeYear", () => {
  it("gives nothing when the year is the same as the one the form started with", () => {
    expect(readFirstFyeYear(form("2021", "2021"))).toBeUndefined();
  });

  it("gives the number when the typed year changed", () => {
    expect(readFirstFyeYear(form("2022", "2021"))).toBe(2022);
  });

  it("gives nothing when the box is blank", () => {
    expect(readFirstFyeYear(form("", "2021"))).toBeUndefined();
  });

  it("gives the typed text back when it is not four digits, so the schema can refuse it", () => {
    expect(readFirstFyeYear(form("20x1", ""))).toBe("20x1");
  });
});
