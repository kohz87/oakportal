import { describe, expect, it } from "vitest";
import { contactSubtitle } from "./contact-subtitle";

describe("contactSubtitle", () => {
  it("shows the total when nothing is searched", () => {
    expect(contactSubtitle(124, 124, false)).toBe("124 individual and corporate contacts");
  });
  it("follows the search and the type filter", () => {
    expect(contactSubtitle(124, 0, true)).toBe("0 of 124 contacts match");
    expect(contactSubtitle(1, 1, true)).toBe("1 of 1 contact matches");
  });
});
