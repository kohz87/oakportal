import { describe, expect, it } from "vitest";
import { findSameSigner } from "./find-same-signer";
import type { WizardSigner } from "./wizard-types";

function signer(id: string, patch: Partial<WizardSigner>): WizardSigner {
  return {
    id,
    name: "Mei Ling Tan",
    role: "Director",
    email: "",
    address: "",
    contactId: null,
    officerId: null,
    group: "A",
    ...patch,
  };
}

describe("findSameSigner", () => {
  it("matches the same contact first, whatever the name or email", () => {
    const list = [signer("a", { contactId: "c1", name: "Old name" }), signer("b", { email: "x@kopi.example" })];
    expect(findSameSigner(list, { contactId: "c1", name: "Mei Ling Tan", email: "other@kopi.example" })?.id).toBe("a");
  });

  it("matches the same email, ignoring case and spaces", () => {
    const list = [signer("a", { email: "Mei.Ling@Kopi.example" })];
    expect(findSameSigner(list, { contactId: null, name: "Someone else", email: "  mei.ling@kopi.EXAMPLE " })?.id).toBe("a");
  });

  it("matches the same name, ignoring case and spaces, when no contact or email settles it", () => {
    const list = [signer("a", { name: "Mei Ling Tan" })];
    expect(findSameSigner(list, { contactId: null, name: "  mei ling tan ", email: "" })?.id).toBe("a");
  });

  it("returns null when nothing matches", () => {
    const list = [signer("a", { name: "Mei Ling Tan", email: "mei@kopi.example", contactId: "c1" })];
    expect(findSameSigner(list, { contactId: "c2", name: "Ravi Kumar", email: "ravi@kopi.example" })).toBeNull();
  });

  it("never matches two empty emails", () => {
    const list = [signer("a", { name: "Mei Ling Tan", email: "" })];
    expect(findSameSigner(list, { contactId: null, name: "Ravi Kumar", email: "" })).toBeNull();
  });

  it("does not match an empty name", () => {
    const list = [signer("a", { name: "" })];
    expect(findSameSigner(list, { contactId: null, name: "  ", email: "" })).toBeNull();
  });

  it("keeps apart two people who share a name but not a contact or email", () => {
    const list = [signer("a", { contactId: "c1", email: "mei.one@kopi.example" })];
    expect(findSameSigner(list, { contactId: "c2", name: "Mei Ling Tan", email: "mei.two@kopi.example" })).toBeNull();
    expect(findSameSigner(list, { contactId: "c2", name: "Mei Ling Tan", email: "" })).toBeNull();
  });

  it("matches by name when the new person has neither a contact nor an email", () => {
    const list = [signer("a", { contactId: "c1", email: "mei.one@kopi.example" })];
    expect(findSameSigner(list, { contactId: null, name: "Mei Ling Tan", email: "" })?.id).toBe("a");
  });
});
