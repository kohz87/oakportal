import { describe, expect, it, vi } from "vitest";
import { addPerson } from "./add-person";

const person = { key: "k", name: "Mei Ling", role: "Director", email: "", address: "", contactId: "c1", officerId: null };

describe("addPerson", () => {
  it("writes nothing to Contacts when the person is refused", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const add = vi.fn();
    const said = await addPerson({ person, typed: "taken@kopi.example", saveToContacts: true, whyNot: () => "Ann is already a signer with this email.", save, add });
    expect(said).toBe("Ann is already a signer with this email.");
    expect(save).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it("saves the typed email, then adds the person with it", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const add = vi.fn();
    expect(await addPerson({ person, typed: " mei@kopi.example ", saveToContacts: true, whyNot: () => null, save, add })).toBeNull();
    expect(save).toHaveBeenCalledWith({ contactId: "c1", email: "mei@kopi.example" });
    expect(add).toHaveBeenCalledWith({ ...person, email: "mei@kopi.example" });
  });

  it("still adds the person when the save cannot be sent, and says so", async () => {
    const add = vi.fn();
    const save = async () => {
      throw new Error("offline");
    };
    expect(await addPerson({ person, typed: "mei@kopi.example", saveToContacts: true, whyNot: () => null, save, add })).toBe(
      "The email could not be saved to Contacts.",
    );
    expect(add).toHaveBeenCalled();
  });
});
