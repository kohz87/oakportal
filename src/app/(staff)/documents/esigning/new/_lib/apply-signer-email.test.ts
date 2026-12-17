import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type { SignerSource } from "./signer-source-types";
import { applySignerEmail, type ApplySignerEmailInput } from "./apply-signer-email";

const person = (patch: Partial<SignerSource> = {}): SignerSource => ({
  key: "officer-o1",
  name: "ZZ UX TEST Mei Ling",
  role: "Director",
  email: "",
  address: "",
  contactId: null,
  officerId: "o1",
  ...patch,
});

describe("applySignerEmail", () => {
  let saveEmail: Mock<ApplySignerEmailInput["saveEmail"]>;
  let link: Mock<ApplySignerEmailInput["link"]>;
  const base = (patch: Partial<ApplySignerEmailInput> = {}): ApplySignerEmailInput => ({
    signer: { contactId: null, officerId: "o1" },
    person: person(),
    typed: "mei@kopi.example",
    saveToContacts: true,
    canLinkOfficer: true,
    others: [],
    saveEmail,
    link,
    ...patch,
  });

  beforeEach(() => {
    saveEmail = vi.fn<ApplySignerEmailInput["saveEmail"]>().mockResolvedValue({ ok: true });
    link = vi.fn<ApplySignerEmailInput["link"]>().mockResolvedValue({ ok: true, outcome: { kind: "saved", contactId: "c9" } });
  });

  it("refuses an invalid or blank email, and writes nothing", async () => {
    expect(await applySignerEmail(base({ typed: "not-an-email" }))).toMatchObject({ patch: null, message: "Enter a valid email address." });
    expect(await applySignerEmail(base({ typed: "   " }))).toMatchObject({ patch: null });
    expect(saveEmail).not.toHaveBeenCalled();
    expect(link).not.toHaveBeenCalled();
  });

  it("refuses an email another signer already uses, ignoring case", async () => {
    const result = await applySignerEmail(base({ typed: "MEI@kopi.example", others: [{ name: "ZZ UX TEST Ann", email: "mei@kopi.example", contactId: null }] }));
    expect(result).toMatchObject({ patch: null, message: "ZZ UX TEST Ann already uses this email." });
  });

  it("writes nothing when Save to Contacts is unticked", async () => {
    const result = await applySignerEmail(base({ saveToContacts: false }));
    expect(result).toMatchObject({ patch: { email: "mei@kopi.example", contactId: null }, message: null });
    expect(saveEmail).not.toHaveBeenCalled();
    expect(link).not.toHaveBeenCalled();
  });

  it("saves the email to the signer's contact, then gives the signer the email", async () => {
    const result = await applySignerEmail(base({ signer: { contactId: "c1", officerId: null }, person: null }));
    expect(saveEmail).toHaveBeenCalledWith({ contactId: "c1", email: "mei@kopi.example" });
    expect(result).toMatchObject({ patch: { email: "mei@kopi.example", contactId: "c1" }, message: null });
  });

  it("still gives the signer the email when the Contacts save fails, with a note", async () => {
    saveEmail.mockRejectedValue(new Error("offline"));
    const result = await applySignerEmail(base({ signer: { contactId: "c1", officerId: null }, person: null }));
    expect(result.patch).toEqual({ email: "mei@kopi.example", contactId: "c1" });
    expect(result.message).toContain("not saved to Contacts");
  });

  it("links every post when the contact of an officer has posts still to link", async () => {
    await applySignerEmail(base({ signer: { contactId: "c1", officerId: "o1" }, person: person({ contactId: "c1", hasUnlinkedPost: true }) }));
    expect(link).toHaveBeenCalledWith({ officerId: "o1", email: "mei@kopi.example", signerContactIds: [] });
  });

  it("gives the officer's new contact to the signer", async () => {
    const result = await applySignerEmail(base());
    expect(result).toMatchObject({ patch: { email: "mei@kopi.example", contactId: "c9" }, message: null });
  });

  it("says whose email it is when Contacts holds it under another name, and saves nothing", async () => {
    link.mockResolvedValue({ ok: true, outcome: { kind: "other-name", name: "ZZ UX TEST Ravi" } });
    const result = await applySignerEmail(base());
    expect(result.patch).toEqual({ email: "mei@kopi.example", contactId: null });
    expect(result.message).toBe("That email belongs to ZZ UX TEST Ravi in Contacts, so nothing was saved there.");
  });

  it("refuses when the person is already a signer", async () => {
    link.mockResolvedValue({ ok: true, outcome: { kind: "already-signer", name: "ZZ UX TEST Ann" } });
    expect(await applySignerEmail(base())).toMatchObject({ patch: null, message: "ZZ UX TEST Ann is already a signer." });
  });

  it("writes nothing for a company officer, or without permission to link", async () => {
    expect((await applySignerEmail(base({ person: person({ isCompany: true }) }))).patch).toEqual({ email: "mei@kopi.example", contactId: null });
    expect((await applySignerEmail(base({ canLinkOfficer: false }))).patch).toEqual({ email: "mei@kopi.example", contactId: null });
    expect(link).not.toHaveBeenCalled();
  });

  it("says whether the email reached Contacts, and whether every post was linked", async () => {
    const contact = { signer: { contactId: "c1", officerId: "o1" }, person: person({ contactId: "c1", hasUnlinkedPost: true }) };
    expect(await applySignerEmail(base({ ...contact, saveToContacts: false }))).toMatchObject({ saved: false, linked: false });
    expect(await applySignerEmail(base(contact))).toMatchObject({ saved: true, linked: true });
    link.mockResolvedValue({ ok: false, error: "No.", fieldErrors: {} });
    expect(await applySignerEmail(base(contact))).toMatchObject({ saved: true, linked: false });
    saveEmail.mockResolvedValue({ ok: false, error: "No.", fieldErrors: {} });
    expect(await applySignerEmail(base(contact))).toMatchObject({ saved: false, linked: false });
    expect(await applySignerEmail(base())).toMatchObject({ saved: false, linked: false });
  });
});
