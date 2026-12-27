import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { storedAgreementPeople } from "./stored-agreement-people";

describe("storedAgreementPeople", () => {
  // Regression: saving a draft took the two stored values for lists whatever they were.
  it("reads the two lists, and anything else that may be stored as nobody", () => {
    const rep = { id: "o1", name: "ZZ Ang", role: null, email: null, phone: null };
    expect(storedAgreementPeople({ authorizedRepresentativeSnapshots: [rep, null, "ZZ"], signerContactIds: ["o1", 7, "contact:c1"] })).toEqual({ representatives: [rep], signerIds: ["o1", "contact:c1"] });
    fc.assert(
      fc.property(fc.anything(), fc.anything(), (authorizedRepresentativeSnapshots, signerContactIds) => {
        const read = storedAgreementPeople({ authorizedRepresentativeSnapshots, signerContactIds });
        expect(read.representatives.every((one) => typeof one === "object" && one !== null)).toBe(true);
        expect(read.signerIds.every((one) => typeof one === "string")).toBe(true);
      }),
    );
  });
});
