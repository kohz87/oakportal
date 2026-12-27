import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadSignerSourcesAction } from "@/app/(staff)/documents/esigning/new/actions/load-signer-sources-action";
import { db } from "@/lib/db/client";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));

let reader: Awaited<ReturnType<typeof makeVaultUser>>;
let creator: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  reader = await makeVaultUser("signer-sources", [["companies", "READ"]]);
  creator = await makeVaultUser("signer-sources-archived", [
    ["companies", "READ"],
    ["contacts", "CREATE"],
    ["contacts", "READ"],
  ]);
});

afterAll(async () => {
  for (const s of [reader, creator]) await deleteTestWorkspace(db, s.workspaceId);
});

// Two officers, the first linked to a contact with a made-up email.
async function officersWithContact(s: typeof reader, deletedAt: Date | null): Promise<string> {
  const contact = await db.contact.create({ data: { workspaceId: s.workspaceId, contactType: "INDIVIDUAL", fullName: "Linked Person", canonicalName: "linked person", deletedAt } });
  await db.contactDetail.create({ data: { workspaceId: s.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "linked.person@kopi.example", isPrimary: true } });
  const base = { workspaceId: s.workspaceId, companyId: s.company.id, role: "DIRECTOR" as const };
  await db.companyOfficer.create({ data: { ...base, name: "Linked Person", contactId: contact.id } });
  await db.companyOfficer.create({ data: { ...base, name: "Unlinked Person" } });
  return contact.id;
}

async function officers(s: typeof reader) {
  mocks.ctx = s.ctx;
  const result = await loadSignerSourcesAction({ companyId: s.company.id, query: "" });
  if (!result.ok) throw new Error("The officers could not be loaded.");
  return [...result.officers].sort((a, b) => a.name.localeCompare(b.name));
}

describe("the company's people on the Signers step", () => {
  it("lists every officer for someone without contacts read, with no contact email", async () => {
    await officersWithContact(reader, null);
    const listed = await officers(reader);
    expect(listed.map((row) => [row.name, row.email, row.contactUnavailable])).toEqual([
      ["Linked Person", "", true],
      ["Unlinked Person", "", false],
    ]);
  });

  it("lists an officer linked to an archived contact, without the contact", async () => {
    await officersWithContact(creator, new Date());
    const listed = await officers(creator);
    expect(listed[0]).toMatchObject({ name: "Linked Person", email: "", contactId: null, contactUnavailable: true });
    expect(listed).toHaveLength(2);
  });

  it("lists a person with several posts once, with the posts in officer order and no ID number or hash", async () => {
    const base = { workspaceId: reader.workspaceId, companyId: reader.company.id, name: "ZZ UX TEST Many Posts", ...idNumberFields("S1234567D") };
    // Made out of order, so the order shown is the officer order and not the order of the records.
    const ceo = await db.companyOfficer.create({ data: { ...base, role: "CEO" } });
    const managing = await db.companyOfficer.create({ data: { ...base, role: "MANAGING_DIRECTOR" } });
    const director = await db.companyOfficer.create({ data: { ...base, role: "DIRECTOR" } });
    const listed = (await officers(reader)).filter((row) => row.name === base.name);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ role: "Director", posts: "Director, Managing director, CEO", officerIds: [director.id, managing.id, ceo.id] });
    for (const secret of [base.idNumberHash!, base.idNumberEncrypted!, "S1234567D"]) expect(JSON.stringify(listed)).not.toContain(secret);
  });
});
