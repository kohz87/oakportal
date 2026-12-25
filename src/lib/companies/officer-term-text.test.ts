import { expect, it } from "vitest";
import { officerTermText } from "./officer-term-text";

const today = new Date("2026-12-25T00:00:00Z");
const text = (appointmentDate: string | null, cessationDate: string | null, isCurrent = true) => officerTermText({ appointmentDate, cessationDate, isCurrent }, today);

it("says when somebody starts or leaves while that day is still to come", () => {
  expect(text("2027-02-28", null)).toBe("Starts 28 Feb 2027");
  expect(text("2020-01-05", "2027-03-31", false)).toBe("5 Jan 2020 · Leaves 31 Mar 2027");
  expect(text("2027-02-28", "2027-03-31")).toBe("Starts 28 Feb 2027 · Leaves 31 Mar 2027");
});

it("keeps the words for a plain and an ended appointment", () => {
  expect(text("2020-01-05", null)).toBe("5 Jan 2020");
  expect(text(null, null)).toBe("Not set");
  expect(text("2020-01-05", "2026-12-25", false)).toBe("5 Jan 2020 · ended 25 Dec 2026");
  expect(text("2020-01-05", null, false)).toBe("5 Jan 2020 · ended Not set");
});
