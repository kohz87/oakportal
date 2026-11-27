import { describe, expect, it } from "vitest";
import { idTypeApplies } from "./id-type-applies";

describe("idTypeApplies", () => {
  it("accepts the types each contact type offers", () => {
    expect(idTypeApplies("INDIVIDUAL", "NRIC")).toBe(true);
    expect(idTypeApplies("CORPORATE", "UEN")).toBe(true);
  });
  it("rejects a type from the other contact type, so an NRIC is never relabelled as a UEN", () => {
    expect(idTypeApplies("CORPORATE", "NRIC")).toBe(false);
    expect(idTypeApplies("INDIVIDUAL", "UEN")).toBe(false);
    expect(idTypeApplies("INDIVIDUAL", null)).toBe(false);
  });
});
