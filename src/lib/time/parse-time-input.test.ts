import { describe, expect, it } from "vitest";
import { parseTimeInput } from "./parse-time-input";

describe("parseTimeInput", () => {
  it.each([
    ["14:00", "14:00"],
    ["9:30", "09:30"],
    ["0930", "09:30"],
    ["10:30am", "10:30"],
    ["10:30 AM", "10:30"],
    ["10.00 a.m.", "10:00"],
    ["2.30 p.m.", "14:30"],
    ["2.30pm", "14:30"],
    ["12am", "00:00"],
    ["12 pm", "12:00"],
    ["1400 hrs", "14:00"],
    ["1400hrs", "14:00"],
    ["14:00 hours", "14:00"],
    ["9 am", "09:00"],
  ])("reads %s as %s", (typed, expected) => {
    expect(parseTimeInput(typed)).toBe(expected);
  });
  it.each(["", "  ", "abc", "25:00", "14:60", "13pm", "0pm", "2400 hrs", "tomorrow", "10:3"])("refuses %j", (typed) => {
    expect(parseTimeInput(typed)).toBeNull();
  });
});
