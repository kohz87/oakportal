import { describe, expect, it, vi } from "vitest";
import { addManualSigner, type AddManualSignerInput } from "./add-manual-signer";

const base = { name: "Ann Lim", role: "Signer", email: "ann.lim@kopi.example", save: true, signerContactIds: ["c9"] };

function input(overrides: Partial<AddManualSignerInput> = {}) {
  const saveContact = vi.fn(async () => ({ ok: true, outcome: { kind: "saved", contactId: "c1" } }) as const);
  const add = vi.fn(() => undefined);
  const whyNot = vi.fn(() => null);
  const value: AddManualSignerInput = { ...base, whyNot, saveContact, add, ...overrides };
  return { value, saveContact, add, whyNot };
}

describe("addManualSigner", () => {
  it("does not touch Contacts when the box is not ticked", async () => {
    const { value, saveContact, add } = input({ save: false });
    expect(await addManualSigner(value)).toEqual({ added: true, message: null });
    expect(saveContact).not.toHaveBeenCalled();
    expect(add).toHaveBeenCalledWith({ name: "Ann Lim", role: "Signer", email: "ann.lim@kopi.example", contactId: null });
  });

  it("saves the name alone to Contacts when there is no email", async () => {
    const { value, saveContact, add } = input({ email: "", save: true });
    expect(await addManualSigner(value)).toEqual({ added: true, message: null });
    expect(saveContact).toHaveBeenCalledWith({ name: "Ann Lim", email: "", signerContactIds: ["c9"] });
    expect(add).toHaveBeenCalledWith({ name: "Ann Lim", role: "Signer", email: "", contactId: "c1" });
  });

  it("links the signer to the contact that already has the email, and says so", async () => {
    const saveContact = vi.fn(async () => ({ ok: true, outcome: { kind: "existing", contactId: "c5", name: "ZZ UX TEST Ravi" } }) as const);
    const { value, add } = input({ saveContact });
    expect(await addManualSigner(value)).toEqual({ added: true, message: "ZZ UX TEST Ravi is already in Contacts with this email, so this signer was linked to that contact." });
    expect(add).toHaveBeenCalledWith({ name: "Ann Lim", role: "Signer", email: "ann.lim@kopi.example", contactId: "c5" });
  });

  it("writes nothing when the person is refused", async () => {
    const { value, saveContact, add } = input({ whyNot: () => "Ann Lim is already a signer with this email." });
    expect(await addManualSigner(value)).toEqual({ added: false, message: "Ann Lim is already a signer with this email." });
    expect(saveContact).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it("saves to Contacts and adds the signer with the contact id", async () => {
    const { value, saveContact, add } = input();
    expect(await addManualSigner(value)).toEqual({ added: true, message: null });
    expect(saveContact).toHaveBeenCalledWith({ name: "Ann Lim", email: "ann.lim@kopi.example", signerContactIds: ["c9"] });
    expect(add).toHaveBeenCalledWith({ name: "Ann Lim", role: "Signer", email: "ann.lim@kopi.example", contactId: "c1" });
  });

  it("adds the signer without a contact and says so when the email is another person's", async () => {
    const saveContact = vi.fn(async () => ({ ok: true, outcome: { kind: "other-name", name: "Ravi Kumar" } }) as const);
    const { value, add } = input({ saveContact });
    expect(await addManualSigner(value)).toEqual({
      added: true,
      message: "That email belongs to Ravi Kumar in Contacts, so nothing was saved there.",
    });
    expect(add).toHaveBeenCalledWith({ name: "Ann Lim", role: "Signer", email: "ann.lim@kopi.example", contactId: null });
  });

  it("does not add an existing signer again", async () => {
    const saveContact = vi.fn(async () => ({ ok: true, outcome: { kind: "already-signer", name: "Ann Lim" } }) as const);
    const { value, add } = input({ saveContact });
    expect(await addManualSigner(value)).toEqual({ added: false, message: "Ann Lim is already a signer." });
    expect(add).not.toHaveBeenCalled();
  });

  it("still adds the signer when the Contacts save throws, and says so", async () => {
    const saveContact = vi.fn(async () => {
      throw new Error("database down");
    });
    const { value, add } = input({ saveContact });
    expect(await addManualSigner(value)).toEqual({ added: true, message: "Added to this envelope, but not saved to Contacts." });
    expect(add).toHaveBeenCalledWith({ name: "Ann Lim", role: "Signer", email: "ann.lim@kopi.example", contactId: null });
  });

  it("returns the refusal from add without marking the person added", async () => {
    const { value } = input({ add: () => "The envelope already has this signer." });
    expect(await addManualSigner(value)).toEqual({ added: false, message: "The envelope already has this signer." });
  });
});
