import { describe, expect, it } from "vitest";
import { headingNote } from "./heading-note";

describe("what a numbered section's settings say about its heading", () => {
  it("is that its name is printed, while the heading over its words is its name", () => {
    expect(headingNote("Opening of bank account", "OPENING OF BANK ACCOUNT")).toBe("Its name is printed as its heading.");
  });

  it("is what prints instead when the two differ, so that nobody takes a new name for a new heading", () => {
    expect(headingNote("ZZ Bank", "OPENING OF BANK ACCOUNT")).toBe("It prints the heading “OPENING OF BANK ACCOUNT”, not its name.");
    expect(headingNote("ZZ Bank", " ")).toBe("Its name is not printed. It prints only its wording.");
  });
});
