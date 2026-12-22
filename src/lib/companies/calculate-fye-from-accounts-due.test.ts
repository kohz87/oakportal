import { describe, expect, it } from "vitest";
import { calculateFyeFromAccountsDue } from "./calculate-fye-from-accounts-due";

describe("calculateFyeFromAccountsDue", () => {
  it("goes back 7 months for a private company and takes the last day of that month", () => {
    expect(calculateFyeFromAccountsDue("2027-07-31", "Local Company", "Private Company Limited By Shares")).toEqual({ day: 31, month: 12 });
  });
  it("goes back 6 months for a public company limited by shares", () => {
    expect(calculateFyeFromAccountsDue("2027-06-30", "Local Company", "Public Company Limited By Shares")).toEqual({ day: 31, month: 12 });
  });
  // Regression: counting from the day made 30 Sep less 7 months "30 Feb", which rolled into March.
  it("does not roll over when the due day does not exist in the month it lands on", () => {
    expect(calculateFyeFromAccountsDue("2027-09-30", "Local Company", "Private Company Limited By Shares")).toEqual({ day: 28, month: 2 });
    expect(calculateFyeFromAccountsDue("2028-09-30", "Local Company", "Private Company Limited By Shares")).toEqual({ day: 29, month: 2 });
    expect(calculateFyeFromAccountsDue("2027-08-31", "Local Company", "Public Company Limited By Shares")).toEqual({ day: 28, month: 2 });
  });
  it("goes back into the year before", () => {
    expect(calculateFyeFromAccountsDue("2027-01-31", "Local Company", "Private Company Limited By Shares")).toEqual({ day: 30, month: 6 });
    expect(calculateFyeFromAccountsDue("2027-12-31", "Local Company", "Exempt Private Company Limited By Shares")).toEqual({ day: 31, month: 5 });
  });
  it("gives nothing for na, blanks, impossible dates and types without the rule", () => {
    const type = "Private Company Limited By Shares";
    expect(calculateFyeFromAccountsDue("na", "Local Company", type)).toBeNull();
    expect(calculateFyeFromAccountsDue(null, "Local Company", type)).toBeNull();
    expect(calculateFyeFromAccountsDue("2027-02-30", "Local Company", type)).toBeNull();
    expect(calculateFyeFromAccountsDue("2027-07-31", "Local Company", "Public Company Limited By Guarantee")).toBeNull();
    expect(calculateFyeFromAccountsDue("2027-07-31", "Business", "")).toBeNull();
  });
});
