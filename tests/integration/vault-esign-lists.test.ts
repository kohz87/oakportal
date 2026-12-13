import "./load-test-env";
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { hasIndexedVaultText } from "@/server/vault/has-indexed-vault-text";
import { listVaultContactOptions } from "@/server/vault/list-vault-contact-options";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

async function makeFile(workspaceId: string) {
  return db.storedFile.create({
    data: { workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
  });
}

describe("vault queue sort", () => {
  it("sorts by what the list shows: words not enum order, capitals ignored, a missing value last, company ties newest first", async () => {
    const a = await makeVaultUser("vault-sort-a", [["vault", "READ"]]);
    try {
      const file = await makeFile(a.workspaceId);
      const base = { workspaceId: a.workspaceId, fileId: file.id, documentType: "PDF", originalFileName: "x.pdf" };
      const zeta = await db.company.create({ data: { workspaceId: a.workspaceId, uen: "201912345K", name: "zeta Traders" } });
      // TREASURY comes before TAX_COMPLIANCE in the database's enum order, but "Tax compliance" comes before "Treasury" in words.
      const first = await db.document.create({ data: { ...base, fileName: "bravo.pdf", category: "TREASURY", subCategory: null, companyId: a.company.id, createdAt: new Date("2026-11-01T00:00:00Z") } });
      const second = await db.document.create({ data: { ...base, fileName: "Alpha.pdf", category: "TAX_COMPLIANCE", companyId: zeta.id, createdAt: new Date("2026-11-02T00:00:00Z") } });
      const third = await db.document.create({ data: { ...base, fileName: "charlie.pdf", category: null, companyId: null, createdAt: new Date("2026-11-03T00:00:00Z") } });
      const coded = await db.document.create({ data: { ...base, fileName: "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf", category: "CONTRACTS", companyId: a.company.id, createdAt: new Date("2026-11-04T00:00:00Z") } });
      const ids = async (sort?: { key: string; dir: string }) => (await listVaultDocuments(a.ctx, { sort })).rows.map((row) => row.id);

      expect(await ids()).toEqual([coded.id, third.id, second.id, first.id]);
      // "Alpha" sorts with "bravo" whatever the capitals; the code name sorts by its readable name ("Contracts · Kopi Lane Holdings · 4 Nov 2026").
      expect(await ids({ key: "fileName", dir: "asc" })).toEqual([second.id, first.id, third.id, coded.id]);
      expect(await ids({ key: "fileName", dir: "desc" })).toEqual([coded.id, third.id, first.id, second.id]);
      expect(await ids({ key: "category", dir: "asc" })).toEqual([coded.id, second.id, first.id, third.id]);
      expect(await ids({ key: "category", dir: "desc" })).toEqual([first.id, second.id, coded.id, third.id]);
      expect(await ids({ key: "uploaded", dir: "asc" })).toEqual([first.id, second.id, third.id, coded.id]);
      // The ad hoc document (no company) goes last in both directions; "Kopi" ties go newest first.
      expect(await ids({ key: "companyName", dir: "asc" })).toEqual([coded.id, first.id, second.id, third.id]);
      expect(await ids({ key: "companyName", dir: "desc" })).toEqual([second.id, coded.id, first.id, third.id]);
      await expect(listVaultDocuments(a.ctx, { sort: { key: "amount", dir: "asc" } })).rejects.toThrow();
    } finally {
      await deleteTestWorkspace(db, a.workspaceId);
    }
  });
});

describe("vault contact options and indexed text", () => {
  it("limits the contacts to the document's company, and says when no page has text", async () => {
    const a = await makeVaultUser("vault-contacts-a", [["vault", "READ"]]);
    try {
      const other = await db.company.create({ data: { workspaceId: a.workspaceId, uen: "201912345K", name: "Other Holdings" } });
      const inside = await db.contact.create({ data: { workspaceId: a.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" } });
      const outside = await db.contact.create({ data: { workspaceId: a.workspaceId, fullName: "Ravi Kumar", contactType: "INDIVIDUAL" } });
      await db.companyContact.create({ data: { workspaceId: a.workspaceId, companyId: a.company.id, contactId: inside.id, relationship: "Director" } });
      await db.companyContact.create({ data: { workspaceId: a.workspaceId, companyId: other.id, contactId: outside.id, relationship: "Director" } });

      expect((await listVaultContactOptions(a.ctx)).map((c) => c.fullName)).toEqual(["Mei Ling Tan", "Ravi Kumar"]);
      expect((await listVaultContactOptions(a.ctx, { companyId: a.company.id })).map((c) => c.fullName)).toEqual(["Mei Ling Tan"]);
      expect(await listVaultContactOptions(a.ctx, { companyId: a.company.id, q: "ravi" })).toEqual([]);

      expect(await hasIndexedVaultText(a.ctx)).toBe(false);
      const file = await makeFile(a.workspaceId);
      const doc = await db.document.create({ data: { workspaceId: a.workspaceId, fileId: file.id, documentType: "PDF", originalFileName: "x.pdf", fileName: "x.pdf" } });
      const processing = await db.processingDocument.create({ data: { workspaceId: a.workspaceId, documentId: doc.id, pipelineStatus: "QUEUED" } });
      await db.documentPage.create({ data: { workspaceId: a.workspaceId, processingDocumentId: processing.id, pageNumber: 1, widthPx: 10, heightPx: 10, text: null } });
      expect(await hasIndexedVaultText(a.ctx)).toBe(false);
      await db.documentPage.create({ data: { workspaceId: a.workspaceId, processingDocumentId: processing.id, pageNumber: 2, widthPx: 10, heightPx: 10, text: "Annual return" } });
      expect(await hasIndexedVaultText(a.ctx)).toBe(true);
    } finally {
      await deleteTestWorkspace(db, a.workspaceId);
    }
  });
});

describe("envelope list sort", () => {
  it("sorts the whole list, then cuts the page, and keeps the tab counts", async () => {
    const a = await makeVaultUser("esign-sort-a", [["esigning", "READ"]]);
    try {
      const zeta = await db.company.create({ data: { workspaceId: a.workspaceId, uen: "201912345K", name: "Zeta Traders" } });
      const make = (title: string, status: "DRAFT" | "SENT" | "COMPLETED", companyId: string | null, days: number) =>
        db.esigningEnvelope.create({
          data: { workspaceId: a.workspaceId, createdById: a.userId, title, status, companyId, certificateId: randomBytes(8).toString("hex"), createdAt: new Date(Date.UTC(2026, 10, days)) },
        });
      const one = await make("Bravo lease", "SENT", a.company.id, 1);
      const two = await make("Alpha minutes", "COMPLETED", zeta.id, 2);
      const three = await make("Charlie note", "DRAFT", null, 3);
      const ids = async (sort?: { key: string; dir: string }) => (await listEnvelopes(a.ctx, { sort })).rows.map((row) => row.id);

      expect(await ids()).toEqual([three.id, two.id, one.id]);
      expect(await ids({ key: "title", dir: "asc" })).toEqual([two.id, one.id, three.id]);
      expect(await ids({ key: "title", dir: "desc" })).toEqual([three.id, one.id, two.id]);
      // Status sorts by the word the list shows: Completed, Draft, In progress (a sent envelope reads so).
      expect(await ids({ key: "status", dir: "asc" })).toEqual([two.id, three.id, one.id]);
      // An ad hoc envelope (no company) goes last in both directions.
      expect(await ids({ key: "companyName", dir: "asc" })).toEqual([one.id, two.id, three.id]);
      expect(await ids({ key: "companyName", dir: "desc" })).toEqual([two.id, one.id, three.id]);
      expect(await ids({ key: "createdAt", dir: "asc" })).toEqual([one.id, two.id, three.id]);
      const sorted = await listEnvelopes(a.ctx, { status: "wait", sort: { key: "title", dir: "asc" } });
      expect(sorted.rows.map((row) => row.id)).toEqual([one.id]);
      expect(sorted.counts.all).toBe(3);
      expect(sorted.total).toBe(1);
      await expect(listEnvelopes(a.ctx, { sort: { key: "signedCount", dir: "asc" } })).rejects.toThrow();
    } finally {
      await deleteTestWorkspace(db, a.workspaceId);
    }
  });
});
