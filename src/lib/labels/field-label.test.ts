import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fieldLabel } from "./field-label";

describe("fieldLabel", () => {
  it("turns placeholder keys into plain labels", () => {
    expect(fieldLabel("custom.agm_time")).toBe("AGM time");
    expect(fieldLabel("custom.agm_date")).toBe("AGM date");
    expect(fieldLabel("meeting.venue")).toBe("Meeting venue");
    expect(fieldLabel("meetingVenue")).toBe("Meeting venue");
    expect(fieldLabel("new_director.idNumber")).toBe("New director ID number");
    expect(fieldLabel("Directors")).toBe("Directors");
  });

  it("never says a word twice in a row", () => {
    expect(fieldLabel("agreement.agreementDate")).toBe("Agreement date");
    const word = fc.constantFrom("agreement", "date", "company", "name", "director");
    fc.assert(fc.property(fc.array(word, { minLength: 1, maxLength: 5 }), fc.constantFrom(".", "_", "-", "camel"), (words, between) => {
      const key = words.map((one, at) => (at === 0 || between !== "camel" ? one : one[0]!.toUpperCase() + one.slice(1))).join(between === "camel" ? "" : between);
      expect(fieldLabel(key).toLowerCase().split(" ")).toEqual(words.filter((one, at) => one !== words[at - 1]));
    }));
  });
});
