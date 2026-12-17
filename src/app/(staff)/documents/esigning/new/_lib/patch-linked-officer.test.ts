import { describe, expect, it } from "vitest";
import { patchLinkedOfficer } from "./patch-linked-officer";

const officer = { key: "o", name: "Mei Ling Tan", role: "Director", email: "", address: "", contactId: null, officerId: "o1" };

describe("patchLinkedOfficer", () => {
  it("gives the newly linked officer the contact and email", () => {
    expect(patchLinkedOfficer([officer], { ...officer, contactId: "c1", email: "mei@kopi.example" })).toEqual([{ ...officer, contactId: "c1", email: "mei@kopi.example" }]);
  });

  it("leaves an officer who already had a contact, and an add without one", () => {
    const linked = { ...officer, contactId: "c2", email: "old@kopi.example" };
    expect(patchLinkedOfficer([linked], { ...officer, contactId: "c1", email: "new@kopi.example" })).toEqual([linked]);
    expect(patchLinkedOfficer([officer], { ...officer, email: "typed@kopi.example" })).toEqual([officer]);
  });
});

describe("patchLinkedOfficer for a linked contact with no email", () => {
  it("shows the email just saved to that contact", () => {
    const waiting = { ...officer, contactId: "c1" };
    expect(patchLinkedOfficer([waiting], { ...waiting, email: "mei@kopi.example" })).toEqual([{ ...waiting, email: "mei@kopi.example" }]);
  });
});
