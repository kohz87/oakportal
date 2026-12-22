import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getSubmission } from "@/server/forms/get-submission";
import { listSubmissions } from "@/server/forms/list-submissions";
import { linkResponseRecord } from "@/server/forms/responses/link-response-record";
import { searchLinkContacts } from "@/server/forms/responses/search-link-contacts";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeRecordContact } from "./helpers/make-record-contact";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// NF13 on the real database: unit mocks hid that the contact search asked for a relation the scoped client refuses.
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let other: Awaited<ReturnType<typeof makeResponseFixture>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const grants = [["forms", "READ"], ["forms", "UPDATE"], ["contacts", "READ"], ["companies", "READ"], ["intake", "APPROVE"], ["intake", "READ"]] as Parameters<typeof makeResponseFixture>[1];
  fx = await makeResponseFixture("forms-link", grants);
  other = await makeResponseFixture("forms-link-other", grants);
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, other.workspaceId);
});

const stored = (id: string) => db.formSubmission.findFirstOrThrow({ where: { id }, select: { companyId: true, contactId: true } });

describe("searchLinkContacts", () => {
  it("finds a contact by name or by email and shows the primary email", async () => {
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Finder", email: "zz-second@example.test" });
    await db.contactDetail.create({ data: { workspaceId: fx.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "zz-main@example.test", isPrimary: true } });
    const found = { id: contact.id, name: "ZZ UX TEST Finder", email: "zz-main@example.test" };
    expect(await searchLinkContacts(fx.staff.ctx, { query: "ux test find" })).toEqual([found]);
    expect(await searchLinkContacts(fx.staff.ctx, { query: "ZZ-SECOND@" })).toEqual([found]);
  });

  it("takes % and _ as typed, and leaves out archived contacts, removed emails and other workspaces", async () => {
    const plain = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Plain", email: "zz-gone@example.test" });
    await db.contactDetail.updateMany({ where: { contactId: plain.id }, data: { deletedAt: new Date() } });
    const gone = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Archived" });
    await db.contact.update({ where: { id: gone.id }, data: { deletedAt: new Date() } });
    await makeRecordContact(other.workspaceId, { name: "ZZ UX TEST Elsewhere" });
    for (const query of ["%", "_", "zz-gone", "Archived", "Elsewhere"]) expect(await searchLinkContacts(fx.staff.ctx, { query })).toEqual([]);
    expect(await searchLinkContacts(fx.staff.ctx, { query: "TEST Plain" })).toEqual([{ id: plain.id, name: "ZZ UX TEST Plain", email: null }]);
  });
});

describe("linkResponseRecord", () => {
  it("links, changes and removes a contact and a company, and the response shows them", async () => {
    const response = await fx.addResponse();
    const ref = { formId: fx.formId, submissionId: response.id };
    const [first, second] = [await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST First" }), await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Second" })];
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Link Pte. Ltd.");

    expect(await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: first.id })).toMatchObject({ changed: true });
    expect(await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, companyId: company.id })).toMatchObject({ changed: true });
    expect(await stored(response.id)).toEqual({ companyId: company.id, contactId: first.id });
    const shown = await getSubmission(fx.staff.ctx, ref);
    expect(shown.links.contact).toEqual({ id: first.id, name: "ZZ UX TEST First", linked: true });
    expect(shown.links.company).toEqual({ id: company.id, name: "ZZ UX TEST Link Pte. Ltd.", linked: true });
    // The list's search box reaches the linked company through raw SQL.
    expect((await listSubmissions(fx.staff.ctx, { formId: fx.formId, q: "TEST Link Pte" })).rows.map((row) => row.id)).toEqual([response.id]);

    expect(await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: second.id })).toMatchObject({ changed: true });
    expect(await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: second.id })).toMatchObject({ changed: false });
    expect(await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: null, companyId: null })).toMatchObject({ changed: true });
    expect(await stored(response.id)).toEqual({ companyId: null, contactId: null });
    expect(await db.auditLog.count({ where: { resourceId: response.id, action: "FORM_RESPONSE_LINKED" } })).toBe(4);
  });

  it("links the pending intake item too, and removing keeps that item and hides it from the response", async () => {
    const response = await fx.addResponse();
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Intake" });
    expect(await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: contact.id })).toMatchObject({ intakeLinked: true });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBe(contact.id);
    await linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: null });
    expect((await getSubmission(fx.staff.ctx, { formId: fx.formId, submissionId: response.id })).links.contact).toEqual({ id: null, name: null, linked: false });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBe(contact.id);
  });

  it("refuses another workspace's record and a person who may not read contacts", async () => {
    const response = await fx.addResponse();
    const theirs = await makeRecordContact(other.workspaceId, { name: "ZZ UX TEST Theirs" });
    await expect(linkResponseRecord(fx.staff.ctx, { submissionId: response.id, contactId: theirs.id })).rejects.toThrow(NotFoundError);
    await expect(linkResponseRecord(other.staff.ctx, { submissionId: response.id, contactId: theirs.id })).rejects.toThrow(NotFoundError);
    const blind = await makeResponseFixture("forms-link-blind", [["forms", "READ"], ["forms", "UPDATE"]]);
    try {
      await expect(searchLinkContacts(blind.staff.ctx, { query: "ZZ" })).rejects.toThrow(PermissionError);
    } finally {
      await deleteTestWorkspace(db, blind.workspaceId);
    }
    expect(await stored(response.id)).toEqual({ companyId: null, contactId: null });
  });
});
