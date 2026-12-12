import { describe, expect, it } from "vitest";
import { notSavedNote } from "./not-saved-note";

describe("notSavedNote", () => {
  it("drops the advice to try again and keeps the reason and reference", () => {
    expect(notSavedNote("Something went wrong. Try again. (Reference ab12)")).toBe("Added to this envelope, but not saved to Contacts. Something went wrong. (Reference ab12)");
    expect(notSavedNote("This officer was changed by someone else. Try again.")).toBe("Added to this envelope, but not saved to Contacts. This officer was changed by someone else.");
    expect(notSavedNote()).toBe("Added to this envelope, but not saved to Contacts.");
  });
});
