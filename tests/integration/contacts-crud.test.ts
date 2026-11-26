import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { createContact } from "@/server/contacts/create-contact";
import { findDuplicateContacts } from "@/server/contacts/find-duplicate-contacts";
import { getContact } from "@/server/contacts/get-contact";
import { linkContactToCompany } from "@/server/contacts/link-contact-to-company";
import { listContacts } from "@/server/contacts/list-contacts";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { revealIdNumber } from "@/server/contacts/reveal-id-number";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { makeMembership } from "./helpers/make-membership";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;
const PLAIN_NRIC = "S1234567D";

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [
    ["contacts", "READ"],
    ["contacts", "CREATE"],
    ["contacts", "UPDATE"],
  ]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

beforeAll(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterAll(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("contacts CRUD", () => {
  it("stores no plain ID number", async () => {
    const { ws, ctx } = await setup("contacts-store");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "s 1234567-d" });
    expect(created.idNumberMasked).toBe("S••••567D");
    const row = await db.contact.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.workspaceId).toBe(ws.id);
    expect(row.idNumberLast4).toBe("567D");
    expect(row.idNumberHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(PLAIN_NRIC);
    expect(JSON.stringify(row)).not.toContain("1234567");
  });

  it("refuses a second contact with the same ID type and number", async () => {
    const { ctx } = await setup("contacts-clash");
    await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await expect(
      createContact(ctx, { fullName: "Mei Ling Tan Two", identificationType: "NRIC", idNumber: PLAIN_NRIC }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("lists contacts with the ID number masked and never plain", async () => {
    const { ctx } = await setup("contacts-list");
    await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await createContact(ctx, { contactType: "CORPORATE", fullName: "Harbourline Logistics Pte Ltd" });
    const rows = await listContacts(ctx, { search: "mei ling" });
    expect(rows).toHaveLength(1);
    expect(rows[0].idNumberMasked).toBe("S••••567D");
    expect(JSON.stringify(rows)).not.toContain("1234567");
  });

  it("reveals the full ID number and writes a VIEW audit entry", async () => {
    const { ws, ctx } = await setup("contacts-reveal");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    expect(await revealIdNumber(ctx, { contactId: created.id })).toBe(PLAIN_NRIC);
    const views = await db.auditLog.findMany({
      where: { workspaceId: ws.id, action: "VIEW", resourceId: created.id },
    });
    expect(views).toHaveLength(1);
    expect(views[0].summary).toBe("Full ID number revealed");
  });

  it("finds a duplicate by ID hash", async () => {
    const { ctx } = await setup("contacts-dup");
    const first = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    const second = await createContact(ctx, { fullName: "M. L. Tan", identificationType: "OTHER", idNumber: "s1234567d" });
    const found = await findDuplicateContacts(ctx, { contactId: second.id });
    expect(found).toEqual([expect.objectContaining({ contactId: first.id, reasons: ["SAME_ID_NUMBER"] })]);
  });

  it("merges links and details into the master and soft-deletes the source", async () => {
    const { ws, ctx } = await setup("contacts-merge");
    const company = await db.company.create({
      data: { workspaceId: ws.id, uen: "201912345K", name: "Kopi Lane Holdings Pte Ltd" },
    });
    const master = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const source = await createContact(ctx, { fullName: "Mei Ling Tan (old)" });
    await linkContactToCompany(ctx, { companyId: company.id, contactId: source.id, relationship: "Director" });
    await addContactDetail(ctx, { contactId: source.id, detailType: "EMAIL", value: "mei.ling@example.test" });

    const result = await mergeContacts(ctx, {
      masterContactId: master.id,
      sourceContactIds: [source.id],
      idempotencyKey: "merge-" + uniqueSuffix(),
    });
    expect(result.alreadyApplied).toBe(false);
    const view = await getContact(ctx, { contactId: master.id });
    expect(view.companies).toEqual([expect.objectContaining({ companyId: company.id, relationship: "Director" })]);
    expect(view.details).toEqual([expect.objectContaining({ detailType: "EMAIL", value: "mei.ling@example.test" })]);
    const sourceRow = await db.contact.findUniqueOrThrow({ where: { id: source.id } });
    expect(sourceRow.deletedAt).not.toBeNull();
    await expect(getContact(ctx, { contactId: source.id })).rejects.toThrow(/not found/i);
  });
});
