import { describe, expect, it } from "vitest";
import { addHolidaySchema } from "./schemas";

function messages(input: object): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of addHolidaySchema.safeParse(input).error?.issues ?? []) (out[issue.path.join(".")] ??= []).push(issue.message);
  return out;
}

describe("addHolidaySchema dates", () => {
  it("never throws on a blank or made-up date, and says one plain thing", () => {
    expect(() => messages({ calendarId: "c", date: "", name: "x" })).not.toThrow();
    expect(messages({ calendarId: "c", date: "", name: "x" })).toEqual({ date: ["Enter the date."] });
    expect(messages({ calendarId: "c", date: "abc", name: "x" })).toEqual({ date: ["Enter a real date, like 15 Mar 2027."] });
    expect(messages({ calendarId: "c", date: "2027-02-30", name: "x" })).toEqual({ date: ["Enter a real date, like 15 Mar 2027."] });
  });
  it("accepts a real day", () => {
    expect(addHolidaySchema.safeParse({ calendarId: "c", date: "2027-03-15", name: "x" }).success).toBe(true);
  });
});
