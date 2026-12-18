import { describe, expect, it } from "vitest";
import { signerContactResult } from "./signer-contact-result";

describe("signerContactResult", () => {
  it("returns the contact id when saved", () => {
    expect(signerContactResult({ ok: true, outcome: { kind: "saved", contactId: "c1" } })).toEqual({ contactId: "c1", refused: null, note: null });
  });

  it("links to the contact that already has the email, naming it only when a name is given", () => {
    expect(signerContactResult({ ok: true, outcome: { kind: "existing", contactId: "c5", name: null } })).toEqual({
      contactId: "c5",
      refused: null,
      note: "This email is already in Contacts, so this signer was linked to that contact.",
    });
  });

  it("refuses an existing signer by name", () => {
    expect(signerContactResult({ ok: true, outcome: { kind: "already-signer", name: "Mei Ling Tan" } })).toEqual({
      contactId: null,
      refused: "Mei Ling Tan is already a signer.",
      note: null,
    });
  });

  it("refuses an existing signer without a name", () => {
    expect(signerContactResult({ ok: true, outcome: { kind: "already-signer", name: null } })).toEqual({
      contactId: null,
      refused: "This person is already a signer.",
      note: null,
    });
  });

  it("says which contact the email belongs to, and that nothing was saved there", () => {
    expect(signerContactResult({ ok: true, outcome: { kind: "other-name", name: "Ravi Kumar" } })).toEqual({
      contactId: null,
      refused: null,
      note: "That email belongs to Ravi Kumar in Contacts, so nothing was saved there.",
    });
  });

  it("says only that nothing was saved when no name is given, so no contact is revealed", () => {
    expect(signerContactResult({ ok: true, outcome: { kind: "other-name", name: null } })).toEqual({
      contactId: null,
      refused: null,
      note: "Added to this envelope. Nothing was saved to Contacts.",
    });
  });

  it("says a failed save after saying the person was added", () => {
    expect(signerContactResult({ ok: false, error: "You do not have permission to create contacts.", fieldErrors: {} })).toEqual({
      contactId: null,
      refused: null,
      note: "Added to this envelope, but not saved to Contacts. You do not have permission to create contacts.",
    });
  });

  it("says the person was added and nothing saved when there is no result", () => {
    expect(signerContactResult(null)).toEqual({ contactId: null, refused: null, note: "Added to this envelope, but not saved to Contacts." });
  });
});
