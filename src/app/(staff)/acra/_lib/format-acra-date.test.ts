import { describe, expect, it } from "vitest";
import { formatAcraDate } from "./format-acra-date";

describe("formatAcraDate", () => {
  it("shows an ISO date as 27 Nov 2013", () => {
    expect(formatAcraDate("2013-11-27")).toBe("27 Nov 2013");
    expect(formatAcraDate("2016-02-01")).toBe("1 Feb 2016");
  });
  it("leaves other text and empty values alone", () => {
    expect(formatAcraDate("27/11/2013")).toBe("27/11/2013");
    expect(formatAcraDate(null)).toBe("");
  });
});
