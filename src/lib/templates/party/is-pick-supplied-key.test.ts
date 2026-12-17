import { describe, expect, it } from "vitest";
import { isPickSuppliedKey } from "./is-pick-supplied-key";

describe("isPickSuppliedKey", () => {
  it("is true for the fields a pick supplies", () => {
    expect(isPickSuppliedKey("selectedContact.name")).toBe(true);
    expect(isPickSuppliedKey("selectedDirector.email")).toBe(true);
    expect(isPickSuppliedKey("selectedShareholder.identificationNumber")).toBe(true);
  });

  it("is false for other fields and other keys", () => {
    expect(isPickSuppliedKey("selectedDirector.signature")).toBe(false);
    expect(isPickSuppliedKey("custom.name")).toBe(false);
  });
});
