import { describe, expect, it } from "vitest";
import { draftValueText } from "./draft-value-text";

describe("draftValueText", () => {
  it("shows a date day first even when the field's name does not say date", () => {
    expect(draftValueText("custom.meeting_on", "2027-03-15")).toBe("15 Mar 2027");
  });
});
