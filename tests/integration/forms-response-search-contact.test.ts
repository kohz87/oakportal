import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listSubmissions } from "@/server/forms/list-submissions";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordContact } from "./helpers/make-record-contact";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// The responses search finds the linked contact's name or email, the same contact the response's page shows.
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let other: Awaited<ReturnType<typeof makeResponseFixture>>;
let blind: Awaited<ReturnType<typeof makeResponseFixture>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const grants = [["forms", "READ"], ["contacts", "READ"]] as Parameters<typeof makeResponseFixture>[1];
  fx = await makeResponseFixture("search-contact", grants);
  other = await makeResponseFixture("search-contact-other", grants);
  blind = await makeResponseFixture("search-contact-blind", [["forms", "READ"]]);
});

afterAll(async () => {
  for (const fixture of [fx, other, blind]) await deleteTestWorkspace(db, fixture.workspaceId);
});

const found = async (from: typeof fx, q: string) => (await listSubmissions(from.staff.ctx, { formId: from.formId, q })).rows.map((row) => row.id);

describe("searching responses by the linked contact", () => {
  it("finds it by name or email when the response itself is linked", async () => {
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Quillon", email: "zz-quillon@example.test" });
    const response = await fx.addResponse({ contactId: contact.id });
    expect(await found(fx, "quillon")).toEqual([response.id]);
    expect(await found(fx, "ZZ-QUILLON@EXAMPLE")).toEqual([response.id]);
  });

  it("finds it through the intake item, until the person removes that link", async () => {
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Brackwell", email: "zz-brackwell@example.test" });
    const response = await fx.addResponse();
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    await db.proposal.update({ where: { id: proposal.id }, data: { contactId: contact.id } });
    expect(await found(fx, "brackwell")).toEqual([response.id]);
    await db.formSubmission.update({ where: { id: response.id }, data: { metadata: { removedLinks: { contact: contact.id } } } });
    expect(await found(fx, "brackwell")).toEqual([]);
  });

  it("finds it through the personal link it came through", async () => {
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Pemberly" });
    const response = await fx.addResponse();
    await db.contactFormLink.create({
      data: { workspaceId: fx.workspaceId, contactId: contact.id, formId: fx.formId, submissionId: response.id, tokenHash: "zz-" + response.id, tokenEncrypted: "zz", linkedById: fx.staff.ctx.userId! },
    });
    expect(await found(fx, "pemberly")).toEqual([response.id]);
  });

  it("does not search by a removed email, or by the contact the response no longer shows", async () => {
    const first = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Ashgrove", email: "zz-old-ash@example.test" });
    const second = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Thornby" });
    await db.contactDetail.updateMany({ where: { contactId: first.id }, data: { deletedAt: new Date() } });
    const response = await fx.addResponse({ contactId: first.id });
    expect(await found(fx, "zz-old-ash")).toEqual([]);
    await db.formSubmission.update({ where: { id: response.id }, data: { contactId: second.id } });
    expect(await found(fx, "ashgrove")).toEqual([]);
  });

  it("finds nothing by the contact for someone without contacts:read", async () => {
    const contact = await makeRecordContact(blind.workspaceId, { name: "ZZ UX TEST Hollis", email: "zz-hollis@example.test" });
    await blind.addResponse({ contactId: contact.id });
    expect(await found(blind, "hollis")).toEqual([]);
  });

  it("cannot reach another workspace's contact: the database refuses the link, and the search finds nothing", async () => {
    const theirs = await makeRecordContact(other.workspaceId, { name: "ZZ UX TEST Elsewhere", email: "zz-elsewhere@example.test" });
    const response = await fx.addResponse();
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    await expect(db.$executeRaw`UPDATE "Proposal" SET "contactId" = ${theirs.id} WHERE "id" = ${proposal.id}`).rejects.toThrow();
    expect(await found(fx, "elsewhere")).toEqual([]);
  });
});
