import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let n = 0;

beforeAll(async () => {
  staff = await makeVaultUser("merge-links", [["contacts", "DELETE"], ["contacts", "READ"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
});

async function contact(name: string) {
  return db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: name, firstName: name.split(" ")[0], lastName: "Tan" } });
}

const merge = (masterContactId: string, sourceContactIds: string[]) =>
  mergeContacts(staff.ctx, { masterContactId, sourceContactIds, idempotencyKey: "merge-links-" + ++n, matchingReasons: [] });

describe("merging contacts keeps the company's primary and point of contact", () => {
  it("carries primary and point-of-contact flags from the folded link onto the master's live link", async () => {
    const master = await contact("Mei Ling Tan");
    const dup = await contact("Mei Lin Tan");
    const base = { workspaceId: staff.workspaceId, companyId: staff.company.id, relationship: "Director" };
    await db.companyContact.create({ data: { ...base, contactId: master.id } });
    await db.companyContact.create({ data: { ...base, contactId: dup.id, isPrimary: true, isPoc: true } });
    await merge(master.id, [dup.id]);
    const live = await db.companyContact.findMany({ where: { workspaceId: staff.workspaceId, companyId: staff.company.id, deletedAt: null } });
    expect(live).toHaveLength(1);
    expect(live[0]?.contactId).toBe(master.id);
    expect(live[0]?.isPrimary).toBe(true);
    expect(live[0]?.isPoc).toBe(true);
  });
});

describe("merging contacts moves the other things that point at the merged contact", () => {
  it("re-points pending intake items, request recipients and vault links to the master", async () => {
    const master = await contact("Arun Nair");
    const dup = await contact("Arun Nayar");
    const proposal = await db.proposal.create({
      data: { workspaceId: staff.workspaceId, source: "AGENT", sourceName: "Score", resource: "contacts", changes: {}, title: "Update Arun", status: "PENDING", contactId: dup.id },
    });
    const request = await db.clientRequest.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, title: "Year-end documents", publicTokenHash: "hash-merge-links-" + Date.now(), createdById: staff.userId },
    });
    const recipient = await db.documentRequestRecipient.create({
      data: { workspaceId: staff.workspaceId, requestId: request.id, contactId: dup.id, name: "Arun Nayar", email: "arun@harbourline.example" },
    });
    const file = await db.storedFile.create({
      data: { workspaceId: staff.workspaceId, storageKey: "test/merge-" + Date.now(), name: "id-copy.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "0".repeat(64) },
    });
    const doc = await db.document.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, fileId: file.id, category: "TREASURY", fileName: "ID copy.pdf", originalFileName: "ID copy.pdf", documentType: "ID copy", uploadedById: staff.userId },
    });
    const link = await db.documentContactLink.create({
      data: { workspaceId: staff.workspaceId, documentId: doc.id, contactId: dup.id, createdById: staff.userId },
    });
    await merge(master.id, [dup.id]);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposal.id } })).contactId).toBe(master.id);
    expect((await db.documentRequestRecipient.findUniqueOrThrow({ where: { id: recipient.id } })).contactId).toBe(master.id);
    expect((await db.documentContactLink.findUniqueOrThrow({ where: { id: link.id } })).contactId).toBe(master.id);
  });
});

describe("merging contacts keeps the pinned signer", () => {
  const pin = (contactId: string) => db.esigningPinnedSigner.create({ data: { workspaceId: staff.workspaceId, contactId, pinnedById: staff.userId } });
  const pinned = async (ids: string[]) =>
    (await db.esigningPinnedSigner.findMany({ where: { workspaceId: staff.workspaceId, contactId: { in: ids } } })).map((row) => row.contactId);

  it("moves a source's pin to the master, once", async () => {
    const master = await contact("ZZ UX TEST Master");
    const one = await contact("ZZ UX TEST One");
    const two = await contact("ZZ UX TEST Two");
    await pin(one.id);
    await pin(two.id);
    await merge(master.id, [one.id, two.id]);
    expect(await pinned([master.id, one.id, two.id])).toEqual([master.id]);
  });

  it("keeps the master's own pin and drops a source's", async () => {
    const master = await contact("ZZ UX TEST Kept");
    const source = await contact("ZZ UX TEST Dropped");
    await pin(master.id);
    await pin(source.id);
    await merge(master.id, [source.id]);
    expect(await pinned([master.id, source.id])).toEqual([master.id]);
  });
});
