import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addContactDetailAction } from "@/app/(staff)/contacts/actions/add-contact-detail-action";
import { updateContactDetailAction } from "@/app/(staff)/contacts/actions/update-contact-detail-action";
import { listSignerEmailCompaniesAction } from "@/app/(staff)/documents/esigning/new/actions/list-signer-email-companies-action";
import { listPinnedSignersAction } from "@/app/(staff)/documents/esigning/new/actions/list-pinned-signers-action";
import { loadSignerSourcesAction } from "@/app/(staff)/documents/esigning/new/actions/load-signer-sources-action";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { getScopedDb } from "@/lib/db/scoped";
import { resolveRepresentatives } from "@/server/agreements/resolve-representatives";
import { resolveClientEmailRecipients } from "@/server/communication/resolve-client-email-recipients";
import { getCompany } from "@/server/companies/get-company";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { applyContactPurposes } from "@/server/contacts/apply-contact-purposes";
import { searchPartyContacts } from "@/server/generation/people/search-party-contacts";
import { searchLinkContacts } from "@/server/forms/responses/search-link-contacts";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import { paletteContactEmails } from "@/server/shell/palette-contact-emails";
import { createContact } from "@/server/contacts/create-contact";
import { findContactByEmail } from "@/server/contacts/find-contact-by-email";
import { getContact } from "@/server/contacts/get-contact";
import { listContacts } from "@/server/contacts/list-contacts";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { listSignerEmailCompanies } from "@/server/esigning/list-signer-email-companies";
import { listPinnedSigners } from "@/server/esigning/list-pinned-signers";
import { pinSigner } from "@/server/esigning/pin-signer";
import { updateSignerContact } from "@/server/esigning/update-signer-contact";
import { loadContactDetails } from "@/server/generation/load-contact-details";
import { loadAddressBook } from "@/server/mailbox-sync/load-address-book";
import { loadPreviewContact } from "@/server/templates/load-preview-contact";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeVaultUser } from "./helpers/make-vault-user";

// Contact details tied to one company (contactId and companyId), as the import copied them: here created first and flagged primary, the
// case in which a lookup that ignores companyId would take them for Main.
const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const MAIN = "wei@zz-main.example";
const TIED = "wei@zz-harbour.example";
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let harbourId: string;
let cedarId: string;
let contactId: string;
let officerId: string;

async function tiedRow(contact: string, companyId: string, detailType: "EMAIL" | "PHONE", value: string) {
  return db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact, companyId, detailType, value, isPrimary: true } });
}
const generalRow = (contact: string, detailType: "EMAIL" | "PHONE", value: string) =>
  db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact, detailType, value } });
const newContact = async (fullName: string) => (await createContact(staff.ctx, { contactType: "INDIVIDUAL", fullName })).id;
const link = (companyId: string, contact: string) => db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId, contactId: contact, relationship: "Director" } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("contact-main-lookups", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["contacts", "UPDATE"],
    ["contacts", "DELETE"],
    ["companies", "READ"],
    ["esigning", "CREATE"],
    ["intake", "READ"],
    ["vault", "READ"],
  ]);
  mocks.ctx = staff.ctx;
  harbourId = (await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200099911Z", name: "ZZ UX TEST Harbour Pte. Ltd." } })).id;
  cedarId = (await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200099912Z", name: "ZZ UX TEST Cedar Pte. Ltd." } })).id;
  contactId = await newContact("ZZ UX TEST Lim Wei");
  await tiedRow(contactId, harbourId, "EMAIL", TIED);
  await tiedRow(contactId, harbourId, "PHONE", "+65 8000 0002");
  await generalRow(contactId, "EMAIL", MAIN);
  await generalRow(contactId, "PHONE", "+65 8000 0001");
  await link(harbourId, contactId);
  await link(cedarId, contactId);
  officerId = (await db.companyOfficer.create({ data: { workspaceId: staff.workspaceId, companyId: harbourId, role: "DIRECTOR", name: "ZZ UX TEST Lim Wei", contactId } })).id;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("a general email or phone comes before one tied to another company", () => {
  it("in the Contacts list, document generation and the template preview", async () => {
    const listed = (await listContacts(staff.ctx, { search: "ZZ UX TEST Lim Wei" })).find((row) => row.id === contactId);
    expect(listed).toMatchObject({ email: MAIN, phone: "+65 8000 0001" });
    expect((await loadContactDetails(staff.ctx, [contactId])).get(contactId)).toEqual({ email: MAIN, phone: "+65 8000 0001" });
    expect(await loadPreviewContact(staff.ctx, contactId)).toMatchObject({ email: MAIN });
  });

  it("on the company page, which shows its own tied email first", async () => {
    const only = await newContact("ZZ UX TEST Company Only");
    await tiedRow(only, harbourId, "EMAIL", "only@zz-harbour.example");
    await link(harbourId, only);
    const view = await getCompany(staff.ctx, { companyId: harbourId });
    expect(view.contacts.find((row) => row.contact?.id === contactId)).toMatchObject({ email: TIED });
    expect(view.contacts.find((row) => row.contact?.id === only)).toMatchObject({ email: "only@zz-harbour.example" });
    const mailed = await resolveClientEmailRecipients(staff.ctx, harbourId, [contactId, only]);
    expect(mailed.recipients.map((row) => row.email)).toEqual([TIED, "only@zz-harbour.example"]);
  });

  it("finds a tied email for the duplicate check, and names the companies on the contact", async () => {
    expect(await getScopedDb(staff.ctx).$transaction((tx) => findContactByEmail(tx, TIED, "ZZ UX TEST Lim Wei"))).toMatchObject({ kind: "same", id: contactId });
    const view = await getContact(staff.ctx, { contactId });
    expect(view.details.filter((detail) => detail.companyId === harbourId)).toHaveLength(2);
    expect(view.detailCompanies.map((company) => company.name)).toContain("ZZ UX TEST Harbour Pte. Ltd.");
  });

  it("maps a tied email to its own company only in the mailbox address book", async () => {
    const book = await loadAddressBook(staff.ctx, "shared@zz-test.example");
    expect(book.get(TIED)).toEqual([harbourId]);
    expect([...(book.get(MAIN) ?? [])].sort()).toEqual([harbourId, cedarId].sort());
  });
});

describe("each other lookup of a contact's email takes the company's own, else a general one", () => {
  it("in the palette, the contact search for links and party search", async () => {
    expect((await paletteContactEmails(staff.ctx, [contactId])).get(contactId)).toBe(MAIN);
    expect((await searchLinkContacts(staff.ctx, { query: "ZZ UX TEST Lim Wei" })).find((row) => row.id === contactId)?.email).toBe(MAIN);
    const parties = await searchPartyContacts(staff.ctx, { search: "ZZ UX TEST Lim Wei" });
    expect(parties.find((row) => row.key === "contact:" + contactId)?.detail).toBe(MAIN);
  });

  it("in request and client email lists, the company's own email for that company and Main for another", async () => {
    for (const [companyId, email] of [[harbourId, TIED], [cedarId, MAIN]] as const) {
      expect((await listRequestContacts(staff.ctx, companyId)).find((row) => row.contactId === contactId)?.email).toBe(email);
      expect((await resolveClientEmailRecipients(staff.ctx, companyId, [contactId])).recipients.map((row) => row.email)).toEqual([email]);
    }
  });

  it("keeps a tied row's primary flag when a new general primary is added", async () => {
    const id = await newContact("ZZ UX TEST Primary");
    const tied = await tiedRow(id, harbourId, "EMAIL", "primary@zz-harbour.example");
    await addContactDetail(staff.ctx, { contactId: id, detailType: "EMAIL", value: "primary@zz-main.example", isPrimary: true });
    expect(await db.contactDetail.findUnique({ where: { id: tied.id } })).toMatchObject({ isPrimary: true });
  });

  it("puts the Used for ticks on the general Main detail", async () => {
    const id = await newContact("ZZ UX TEST Purposes");
    const tied = await tiedRow(id, harbourId, "EMAIL", "purposes@zz-harbour.example");
    const general = await generalRow(id, "EMAIL", "purposes@zz-main.example");
    await getScopedDb(staff.ctx).$transaction((tx) => applyContactPurposes(tx, staff.ctx, { id, fullName: "ZZ UX TEST Purposes" }, { add: ["Finance matters"], remove: [] }));
    expect((await db.contactDetail.findUnique({ where: { id: general.id } }))?.purposes).toEqual(["Finance matters"]);
    expect((await db.contactDetail.findUnique({ where: { id: tied.id } }))?.purposes).toEqual([]);
  });
});

describe("checks that come with the lists", () => {
  it("drops an archived or inactive contact's tied email from the mailbox address book", async () => {
    const id = await newContact("ZZ UX TEST Gone");
    await tiedRow(id, harbourId, "EMAIL", "gone@zz-harbour.example");
    expect((await loadAddressBook(staff.ctx, "shared@zz-test.example")).has("gone@zz-harbour.example")).toBe(true);
    await db.contact.update({ where: { id }, data: { isActive: false } });
    expect((await loadAddressBook(staff.ctx, "shared@zz-test.example")).has("gone@zz-harbour.example")).toBe(false);
  });

  it("refuses for permission before looking at the input", async () => {
    const none = { ...staff.ctx, roleId: (await makeRole(staff.workspaceId, [])) .id };
    await expect(updateSignerContact(none, { contactId: "" })).rejects.toThrow(PermissionError);
    await expect(listPinnedSigners(none, { companyId: "" })).rejects.toThrow(PermissionError);
  });
});

describe("a contact whose only email and phone are kept for a company still shows them", () => {
  const EMAIL = "solo@zz-harbour.example";
  const PHONE = "+65 8000 0009";
  const NAME = "ZZ UX TEST Solo";
  let solo: string;

  beforeAll(async () => {
    solo = await newContact(NAME);
    await tiedRow(solo, harbourId, "EMAIL", EMAIL);
    await tiedRow(solo, harbourId, "PHONE", PHONE);
    await link(cedarId, solo);
  });

  it("in the Contacts list, labelled with the company, and in documents", async () => {
    const listed = (await listContacts(staff.ctx, { search: NAME })).find((row) => row.id === solo);
    expect(listed).toMatchObject({ email: EMAIL, phone: PHONE, emailCompany: "ZZ UX TEST Harbour", phoneCompany: "ZZ UX TEST Harbour" });
    expect((await loadContactDetails(staff.ctx, [solo])).get(solo)).toEqual({ email: EMAIL, phone: PHONE });
    expect(await loadPreviewContact(staff.ctx, solo)).toMatchObject({ email: EMAIL, phone: PHONE });
  });

  it("in the palette, the contact search for links and party search, labelled", async () => {
    const shown = EMAIL + " · ZZ UX TEST Harbour";
    expect((await paletteContactEmails(staff.ctx, [solo])).get(solo)).toBe(shown);
    expect((await searchLinkContacts(staff.ctx, { query: NAME })).find((row) => row.id === solo)?.email).toBe(shown);
    expect((await searchPartyContacts(staff.ctx, { search: NAME })).find((row) => row.key === "contact:" + solo)?.detail).toBe(shown);
  });

  it("for another company's page, request list and signer search, labelled where listed", async () => {
    const view = await getCompany(staff.ctx, { companyId: cedarId });
    expect(view.contacts.find((row) => row.contact?.id === contactId)).toMatchObject({ email: MAIN, phone: "+65 8000 0001" });
    expect(view.contacts.find((row) => row.contact?.id === solo)).toMatchObject({ email: EMAIL, phone: PHONE, emailCompany: "ZZ UX TEST Harbour" });
    expect((await listRequestContacts(staff.ctx, cedarId)).find((row) => row.contactId === solo)).toMatchObject({ email: EMAIL, emailCompany: "ZZ UX TEST Harbour" });
    const found = await loadSignerSourcesAction({ companyId: null, forCompanyId: cedarId, query: NAME });
    expect(found.ok && found.contacts.find((row) => row.contactId === solo)?.email).toBe(EMAIL);
  });

  it("is never mailed another company's address without a screen: client email and primary contacts refuse them", async () => {
    await expect(resolveClientEmailRecipients(staff.ctx, cedarId, [solo])).rejects.toThrow(ValidationError);
    await expect(resolveClientEmailRecipients(staff.ctx, cedarId, [contactId, solo])).rejects.toThrow(ValidationError);
    expect((await resolveClientEmailRecipients(staff.ctx, harbourId, [contactId])).recipients.map((row) => row.email)).toEqual([TIED]);
    await db.companyContact.updateMany({ where: { companyId: cedarId, contactId: { in: [contactId, solo] } }, data: { isPrimary: true } });
    expect((await listPrimaryRequestContacts(staff.ctx, cedarId)).map((row) => row.email)).toEqual([MAIN]);
    await db.companyContact.updateMany({ where: { companyId: cedarId }, data: { isPrimary: false } });
  });

  it("marks a signer's email that is kept for another company, and no other", async () => {
    const signers = [
      { id: "a", contactId: solo, email: EMAIL },
      { id: "b", contactId, email: MAIN },
      { id: "c", contactId, email: TIED },
    ];
    expect(await listSignerEmailCompanies(staff.ctx, { companyId: cedarId, signers })).toEqual({ a: "ZZ UX TEST Harbour", c: "ZZ UX TEST Harbour" });
    expect(await listSignerEmailCompanies(staff.ctx, { companyId: harbourId, signers })).toEqual({});
    const action = await listSignerEmailCompaniesAction({ companyId: cedarId, signers });
    expect(action.ok && action.companies.a).toBe("ZZ UX TEST Harbour");
  });
});

describe("e-signing takes the envelope company's email first", () => {
  it("for officers and contacts", async () => {
    const officers = await loadSignerSourcesAction({ companyId: harbourId, query: "" });
    expect(officers.ok && officers.officers[0]).toMatchObject({ email: TIED });
    for (const [forCompanyId, email] of [[harbourId, TIED], [cedarId, MAIN], [null, MAIN]] as const) {
      const found = await loadSignerSourcesAction({ companyId: null, forCompanyId, query: "ZZ UX TEST Lim Wei" });
      expect(found.ok && found.contacts.find((row) => row.contactId === contactId)?.email).toBe(email);
    }
  });

  it("for pinned signers, falling back to another company's email for a contact with nothing else", async () => {
    const only = await newContact("ZZ UX TEST Pinned Only");
    await tiedRow(only, harbourId, "EMAIL", "pinned@zz-harbour.example");
    await pinSigner(staff.ctx, { contactId });
    await pinSigner(staff.ctx, { contactId: only });
    const emails = async (companyId: string | null) => Object.fromEntries((await listPinnedSigners(staff.ctx, { companyId })).map((row) => [row.contactId, row.email]));
    expect(await emails(harbourId)).toEqual({ [contactId]: TIED, [only]: "pinned@zz-harbour.example" });
    expect(await emails(null)).toEqual({ [contactId]: MAIN, [only]: "pinned@zz-harbour.example" });
    const shown = await listPinnedSignersAction(harbourId);
    expect(shown.ok && shown.pinned.find((row) => row.contactId === contactId)?.email).toBe(TIED);
  });

  it("for an agreement's signer and representative", async () => {
    const resolved = await resolveRepresentatives(staff.ctx, harbourId, [officerId], [officerId]);
    expect(resolved.signers[0]).toMatchObject({ email: TIED });
    expect(resolved.representatives[0]).toMatchObject({ email: TIED, phone: "+65 8000 0002" });
  });
});

describe("writing Main and merging", () => {
  it("never promotes or overwrites a tied row when a signer's email becomes Main", async () => {
    const id = await newContact("ZZ UX TEST Promote");
    const tied = await tiedRow(id, harbourId, "EMAIL", "promote@zz-harbour.example");
    // The same address saved for no company is added as a general Main one; the tied row is not reused.
    await updateSignerContact(staff.ctx, { contactId: id, email: "promote@zz-harbour.example", companyId: null });
    const rows = await db.contactDetail.findMany({ where: { contactId: id, deletedAt: null }, orderBy: { createdAt: "asc" } });
    expect(rows.map((row) => [row.companyId, row.isPrimary])).toEqual([[harbourId, true], [null, true]]);
    expect(rows[0]!.id).toBe(tied.id);
  });

  it("keeps a tied detail and a general one with the same value apart when contacts are merged", async () => {
    const master = await newContact("ZZ UX TEST Merge");
    const source = await newContact("ZZ UX TEST Merge");
    await generalRow(master, "EMAIL", "merge@zz-test.example");
    await tiedRow(source, harbourId, "EMAIL", "merge@zz-test.example");
    await mergeContacts(staff.ctx, { masterContactId: master, sourceContactIds: [source], idempotencyKey: "zz-merge-tied-1" });
    const rows = await db.contactDetail.findMany({ where: { contactId: master, deletedAt: null } });
    expect(rows.map((row) => row.companyId).sort()).toEqual([harbourId, null].sort());
  });
});

describe("the contact page's actions", () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [name, value] of Object.entries(fields)) data.set(name, value);
    return data;
  };

  it("adds a detail for the chosen company, and a general one without a company, then edits it", async () => {
    const id = await newContact("ZZ UX TEST Actions");
    expect(await addContactDetailAction(null, form({ contactId: id, detailType: "EMAIL", value: "a@zz-test.example", companyId: harbourId }))).toEqual({ ok: true });
    expect(await addContactDetailAction(null, form({ contactId: id, detailType: "EMAIL", value: "b@zz-test.example", companyId: "" }))).toEqual({ ok: true });
    const rows = await db.contactDetail.findMany({ where: { contactId: id }, orderBy: { createdAt: "asc" } });
    expect(rows.map((row) => row.companyId)).toEqual([harbourId, null]);
    expect(await updateContactDetailAction(null, form({ contactId: id, detailId: rows[0]!.id, value: "c@zz-test.example", label: "" }))).toEqual({ ok: true });
    expect(await db.contactDetail.findUnique({ where: { id: rows[0]!.id } })).toMatchObject({ value: "c@zz-test.example", companyId: harbourId });
  });
});
