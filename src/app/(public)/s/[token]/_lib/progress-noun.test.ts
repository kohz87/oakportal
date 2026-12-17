import { describe, expect, it } from "vitest";
import { progressNoun } from "./progress-noun";
import type { SignField } from "./signing-model";

describe("progressNoun", () => {
  const field = (type: string, required = true): SignField => ({
    id: "ZZ-" + type + "-" + required,
    documentId: "d1",
    documentName: "ZZ UX TEST.pdf",
    type,
    page: 1,
    x: 0,
    y: 0,
    width: 0.1,
    height: 0.05,
    name: "ZZ UX TEST field",
    required,
    value: "",
  });

  it("says signed when every needed field is a signature or initials box", () => {
    expect(progressNoun([field("SIGNATURE"), field("INITIALS"), field("SIGNATURE")])).toBe("signed");
  });

  it("says done when a required text field is needed too", () => {
    expect(progressNoun([field("SIGNATURE"), field("TEXT")])).toBe("done");
  });

  it("still says signed when the only other fields are optional text or a date", () => {
    expect(progressNoun([field("SIGNATURE"), field("TEXT", false), field("DATE_SIGNED")])).toBe("signed");
  });

  it("says done when there are no fields", () => {
    expect(progressNoun([])).toBe("done");
  });
});
