import { describe, expect, it } from "vitest";
import { asksPastOrFutureDay } from "./asks-past-or-future-day";

describe("asksPastOrFutureDay", () => {
  it.each(["Date of birth", "Birthday", "DOB", "D.O.B.", "Director's D.O.B. (dd/mm/yyyy)", "D. O. B.", "d/o/b", "DoB", "F.Y.E.", "director_dob", "dateOfBirth", "company.incorporationDate", "Date incorporated", "Passport expiry", "passport_issue_date", "Expires on", "Valid until", "Financial year end", "fye"])("knows %s", (name) => {
    expect(asksPastOrFutureDay(name)).toBe(true);
  });
  it.each(["Date of visit", "Start date", "Date of appointment", "Signed on", "Date of resolution", "Newborn care", "Do bring this on", "", null, undefined])("lets %s have Today", (name) => {
    expect(asksPastOrFutureDay(name)).toBe(false);
  });
  it("looks at the label and the key", () => {
    expect(asksPastOrFutureDay("When?", "birth_date")).toBe(true);
  });
});
