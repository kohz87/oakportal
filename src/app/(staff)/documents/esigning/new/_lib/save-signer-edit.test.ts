import { describe, expect, it, vi } from "vitest";
import type { SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { SignerSource } from "./signer-source-types";
import { saveSignerEdit, type SaveSignerEditInput } from "./save-signer-edit";

const officerPerson = (patch: Partial<SignerSource> = {}): SignerSource => ({
  key: "officer-o1",
  name: "ZZ UX TEST Mei Ling",
  role: "Director",
  email: "",
  address: "",
  contactId: null,
  officerId: "o1",
  ...patch,
});

const base = (patch: Partial<SaveSignerEditInput> = {}): SaveSignerEditInput => ({
  signer: { name: "ZZ UX TEST Wei", email: "wei@zz-main.example", contactId: "c1", officerId: null },
  name: "ZZ UX TEST Wei",
  email: "wei@zz-main.example",
  mode: "update",
  toggle: true,
  context: { companyId: "co1", person: null, canLinkOfficer: false, signerContactIds: ["c2"] },
  update: vi.fn(async () => ({ ok: true as const })),
  save: vi.fn(async () => ({ ok: true as const, outcome: { kind: "saved", contactId: "c9" } as SignerContactOutcome })),
  ...patch,
});

describe("saveSignerEdit: update", () => {
  it("sends nothing when the toggle is off", async () => {
    const input = base({ toggle: false, name: "ZZ UX TEST Wei Two", email: "two@zz-main.example" });
    const result = await saveSignerEdit(input);
    expect(input.update).not.toHaveBeenCalled();
    expect(result).toEqual({ patch: { name: "ZZ UX TEST Wei Two", email: "two@zz-main.example", contactId: "c1" }, message: null, saved: false });
  });

  it("sends nothing in mode none", async () => {
    const input = base({ mode: "none", name: "ZZ UX TEST Wei Two" });
    await saveSignerEdit(input);
    expect(input.update).not.toHaveBeenCalled();
    expect(input.save).not.toHaveBeenCalled();
  });

  it("sends only the changed name", async () => {
    const input = base({ name: "ZZ UX TEST Wei Two" });
    const result = await saveSignerEdit(input);
    expect(input.update).toHaveBeenCalledWith({ contactId: "c1", name: "ZZ UX TEST Wei Two", email: undefined, companyId: "co1" });
    expect(result.saved).toBe(true);
    expect(result.patch).toEqual({ name: "ZZ UX TEST Wei Two", email: "wei@zz-main.example", contactId: "c1" });
  });

  it("sends only the changed email, ignoring case", async () => {
    const input = base({ email: "WEI@zz-main.example" });
    await saveSignerEdit(input);
    expect(input.update).not.toHaveBeenCalled();
    const changed = base({ email: "wei@zz-other.example" });
    await saveSignerEdit(changed);
    expect(changed.update).toHaveBeenCalledWith({ contactId: "c1", name: undefined, email: "wei@zz-other.example", companyId: "co1" });
  });

  it("sends nothing when nothing changed", async () => {
    const input = base();
    await saveSignerEdit(input);
    expect(input.update).not.toHaveBeenCalled();
  });

  it("links the other posts even when nothing changed", async () => {
    const input = base({
      signer: { name: "ZZ UX TEST Wei", email: "wei@zz-main.example", contactId: "c1", officerId: "o1" },
      context: { companyId: "co1", person: officerPerson({ hasUnlinkedPost: true }), canLinkOfficer: true, signerContactIds: ["c2"] },
    });
    const result = await saveSignerEdit(input);
    expect(input.update).not.toHaveBeenCalled();
    expect(input.save).toHaveBeenCalledWith({ officerId: "o1", email: "wei@zz-main.example", signerContactIds: ["c2"] });
    expect(result).toMatchObject({ message: null, saved: true });
    const failed = { ...input, save: vi.fn(async () => Promise.reject(new Error("offline"))) };
    expect(await saveSignerEdit(failed)).toMatchObject({ message: "Not every post could be linked to the contact.", saved: false });
  });

  it("does not send an emptied email", async () => {
    const input = base({ email: "" });
    await saveSignerEdit(input);
    expect(input.update).not.toHaveBeenCalled();
  });

  it("keeps the form open with the server error when the update fails", async () => {
    const input = base({ name: "ZZ UX TEST Wei Two", update: vi.fn(async () => ({ ok: false as const, error: "Contact not found.", fieldErrors: {} })) });
    const result = await saveSignerEdit(input);
    expect(result).toEqual({ patch: null, message: "Contact not found.", saved: false });
  });

  it("keeps the form open with a plain message when the update throws", async () => {
    const input = base({ name: "ZZ UX TEST Wei Two", update: vi.fn(async () => Promise.reject(new Error("boom"))) });
    const result = await saveSignerEdit(input);
    expect(result.patch).toBeNull();
    expect(result.message).toBe("The contact could not be updated. Check your connection and try again.");
  });

  it("links the unlinked posts of the person after the update", async () => {
    const input = base({
      signer: { name: "ZZ UX TEST Wei", email: "wei@zz-main.example", contactId: "c1", officerId: "o1" },
      email: "wei@zz-other.example",
      context: { companyId: "co1", person: officerPerson({ hasUnlinkedPost: true }), canLinkOfficer: true, signerContactIds: ["c2"] },
    });
    const result = await saveSignerEdit(input);
    expect(input.save).toHaveBeenCalledWith({ officerId: "o1", email: "wei@zz-other.example", signerContactIds: ["c2"] });
    expect(result).toEqual({ patch: { name: "ZZ UX TEST Wei", email: "wei@zz-other.example", contactId: "c1" }, message: null, saved: true });
  });

  it("gives a note when the post could not be linked", async () => {
    const input = base({
      signer: { name: "ZZ UX TEST Wei", email: "wei@zz-main.example", contactId: "c1", officerId: "o1" },
      email: "wei@zz-other.example",
      context: { companyId: "co1", person: officerPerson({ hasUnlinkedPost: true }), canLinkOfficer: true, signerContactIds: [] },
      save: vi.fn(async () => ({ ok: false as const, error: "no", fieldErrors: {} })),
    });
    const result = await saveSignerEdit(input);
    expect(result.patch).toEqual({ name: "ZZ UX TEST Wei", email: "wei@zz-other.example", contactId: "c1" });
    expect(result.message).toBe("Saved, but not every post could be linked to the contact.");
    expect(result.saved).toBe(true);
  });
});

describe("saveSignerEdit: create", () => {
  it("creates a contact for someone else by name and email", async () => {
    const input = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Lim", email: "lim@zz-test.example", contactId: null, officerId: null },
      name: "ZZ UX TEST Lim",
      email: "lim@zz-test.example",
      save: vi.fn(async () => ({ ok: true as const, outcome: { kind: "saved", contactId: "c9" } as SignerContactOutcome })),
    });
    const result = await saveSignerEdit(input);
    expect(input.save).toHaveBeenCalledWith({ officerId: undefined, name: "ZZ UX TEST Lim", email: "lim@zz-test.example", signerContactIds: ["c2"] });
    expect(result).toEqual({ patch: { name: "ZZ UX TEST Lim", email: "lim@zz-test.example", contactId: "c9" }, message: null, saved: true });
  });

  it("sends the officer's name only when it changed", async () => {
    const input = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Mei Ling", email: "", contactId: null, officerId: "o1" },
      name: "ZZ UX TEST Mei Ling",
      email: "mei@zz-test.example",
    });
    await saveSignerEdit(input);
    expect(input.save).toHaveBeenCalledWith({ officerId: "o1", name: undefined, email: "mei@zz-test.example", signerContactIds: ["c2"] });
    const renamed = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Mei Ling", email: "", contactId: null, officerId: "o1" },
      name: "ZZ UX TEST Mei Lin",
      email: "mei@zz-test.example",
    });
    await saveSignerEdit(renamed);
    expect(renamed.save).toHaveBeenCalledWith({ officerId: "o1", name: "ZZ UX TEST Mei Lin", email: "mei@zz-test.example", signerContactIds: ["c2"] });
  });

  it("leaves the contact empty when the name belongs to another contact", async () => {
    const input = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Lim", email: "", contactId: null, officerId: null },
      name: "ZZ UX TEST Lim",
      email: "wei@zz-main.example",
      save: vi.fn(async () => ({ ok: true as const, outcome: { kind: "other-name", name: "ZZ UX TEST Wei" } as SignerContactOutcome })),
    });
    const result = await saveSignerEdit(input);
    expect(result.patch).toEqual({ name: "ZZ UX TEST Lim", email: "wei@zz-main.example", contactId: null });
    expect(result.message).toBe("That email belongs to ZZ UX TEST Wei in Contacts, so nothing was saved there.");
    expect(result.saved).toBe(false);
  });

  it("refuses when the person is already a signer", async () => {
    const input = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Lim", email: "", contactId: null, officerId: null },
      name: "ZZ UX TEST Lim",
      email: "wei@zz-main.example",
      save: vi.fn(async () => ({ ok: true as const, outcome: { kind: "already-signer", name: "ZZ UX TEST Wei" } as SignerContactOutcome })),
    });
    const result = await saveSignerEdit(input);
    expect(result).toEqual({ patch: null, message: "ZZ UX TEST Wei is already a signer.", saved: false });
  });

  it("keeps the form open when the save fails", async () => {
    const input = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Lim", email: "", contactId: null, officerId: null },
      name: "ZZ UX TEST Lim",
      email: "lim@zz-test.example",
      save: vi.fn(async () => ({ ok: false as const, error: "Something went wrong.", fieldErrors: {} })),
    });
    const result = await saveSignerEdit(input);
    expect(result.patch).toBeNull();
    expect(result.saved).toBe(false);
    expect(result.message).toBe("This signer could not be saved to Contacts. Something went wrong.");
  });

  it("does not say the signer was added when the save cannot be sent", async () => {
    const input = base({
      mode: "create",
      signer: { name: "ZZ UX TEST Lim", email: "", contactId: null, officerId: null },
      name: "ZZ UX TEST Lim",
      email: "lim@zz-test.example",
      save: vi.fn(async () => Promise.reject(new Error("offline"))),
    });
    const result = await saveSignerEdit(input);
    expect(result).toEqual({ patch: null, message: "This signer could not be saved to Contacts. Check your connection and try again.", saved: false });
  });
});

describe("saveSignerEdit: create with nothing changed", () => {
  it("sends nothing without an email, so no empty contact is made", async () => {
    for (const officerId of ["o1", null]) {
      const input = base({ mode: "create", signer: { name: "ZZ UX TEST Mei Ling", email: "", contactId: null, officerId }, name: "ZZ UX TEST Mei Ling", email: "" });
      expect(await saveSignerEdit(input)).toEqual({ patch: { name: "ZZ UX TEST Mei Ling", email: "", contactId: null }, message: null, saved: false });
      expect(input.save).not.toHaveBeenCalled();
    }
  });

  it("still saves, because the toggle is on", async () => {
    const input = base({ mode: "create", signer: { name: "ZZ UX TEST Lim", email: "lim@zz-test.example", contactId: null, officerId: null }, name: "ZZ UX TEST Lim", email: "lim@zz-test.example" });
    expect(await saveSignerEdit(input)).toMatchObject({ patch: { contactId: "c9" }, saved: true });
    expect(input.save).toHaveBeenCalledOnce();
  });
});
