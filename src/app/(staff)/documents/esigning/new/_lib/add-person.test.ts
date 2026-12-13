import { describe, expect, it, vi } from "vitest";
import { addPerson } from "./add-person";

const person = { key: "k", name: "Mei Ling", role: "Director", email: "", address: "", contactId: "c1", officerId: null };

describe("addPerson", () => {
  it("writes nothing to Contacts when the person is refused", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const add = vi.fn();
    const said = await addPerson({ person, typed: "taken@kopi.example", saveToContacts: true, whyNot: () => "Ann is already a signer with this email.", save, add });
    expect(said).toEqual({ added: false, message: "Ann is already a signer with this email." });
    expect(save).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it("saves the typed email, then adds the person with it", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const add = vi.fn();
    expect(await addPerson({ person, typed: " mei@kopi.example ", saveToContacts: true, whyNot: () => null, save, add })).toEqual({ added: true, message: null });
    expect(save).toHaveBeenCalledWith({ contactId: "c1", email: "mei@kopi.example" });
    expect(add).toHaveBeenCalledWith({ ...person, email: "mei@kopi.example" });
  });

  it("still adds the person when the save cannot be sent, and says so", async () => {
    const add = vi.fn();
    const save = async () => {
      throw new Error("offline");
    };
    expect(await addPerson({ person, typed: "mei@kopi.example", saveToContacts: true, whyNot: () => null, save, add })).toEqual({
      added: true,
      message: "Added to this envelope, but not saved to Contacts.",
    });
    expect(add).toHaveBeenCalled();
  });
});

describe("addPerson, an officer with no contact record", () => {
  const officer = { ...person, contactId: null, officerId: "o1" };
  const typed = "mei@kopi.example";
  const save = async () => ({ ok: true }) as const;
  const saved = async () => ({ ok: true, outcome: { kind: "saved", contactId: "c9" } }) as const;
  const base = { person: officer, typed, saveToContacts: true, whyNot: () => null, save };

  it("creates and links the contact, and the signer carries its id", async () => {
    const link = vi.fn(saved);
    const add = vi.fn();
    expect(await addPerson({ ...base, link, signerContactIds: ["c2"], add })).toEqual({ added: true, message: null });
    expect(link).toHaveBeenCalledWith({ officerId: "o1", email: typed, signerContactIds: ["c2"] });
    expect(add).toHaveBeenCalledWith({ ...officer, email: typed, contactId: "c9" });
  });

  it("adds without a contact and says so when the email is another person's", async () => {
    const link = async () => ({ ok: true, outcome: { kind: "other-name", name: "Ravi Kumar" } }) as const;
    const add = vi.fn();
    expect(await addPerson({ ...base, link, add })).toEqual({ added: true, message: "That email belongs to Ravi Kumar in Contacts, so nothing was saved there." });
    expect(add).toHaveBeenCalledWith({ ...officer, email: typed, contactId: null });
  });

  it("does not add a contact that is already a signer", async () => {
    const link = async () => ({ ok: true, outcome: { kind: "already-signer", name: "Mei Ling" } }) as const;
    const add = vi.fn();
    expect(await addPerson({ ...base, link, add })).toEqual({ added: false, message: "Mei Ling is already a signer." });
    expect(add).not.toHaveBeenCalled();
  });

  it("still adds the person when the save throws, and says so", async () => {
    const link = async () => {
      throw new Error("offline");
    };
    const add = vi.fn();
    expect(await addPerson({ ...base, link, add })).toEqual({ added: true, message: "Added to this envelope, but not saved to Contacts." });
    expect(add).toHaveBeenCalledWith({ ...officer, email: typed });
  });

  it("writes nothing when the box is unticked or the person is refused", async () => {
    const link = vi.fn(saved);
    await addPerson({ ...base, saveToContacts: false, link, add: vi.fn() });
    await addPerson({ ...base, whyNot: () => "Mei Ling is already a signer.", link, add: vi.fn() });
    expect(link).not.toHaveBeenCalled();
  });
});
