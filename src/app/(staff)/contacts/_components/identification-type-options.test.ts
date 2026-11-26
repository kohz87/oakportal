import { describe, expect, it } from "vitest";
import { identificationTypeOptions } from "./identification-type-options";

describe("identificationTypeOptions", () => {
  it("offers UEN and Other for a company", () => {
    expect(identificationTypeOptions("CORPORATE")).toEqual([
      { value: "UEN", label: "UEN" },
      { value: "OTHER", label: "Other" },
    ]);
  });

  it("offers NRIC, FIN and Passport for an individual", () => {
    expect(identificationTypeOptions("INDIVIDUAL")).toEqual([
      { value: "NRIC", label: "NRIC" },
      { value: "FIN", label: "FIN" },
      { value: "PASSPORT", label: "Passport" },
    ]);
  });
});
