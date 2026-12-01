import "./load-test-env";
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

async function makeFile(workspaceId: string) {
  return db.storedFile.create({
    data: { workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
  });
}

describe("vault status counts", () => {
  it("follow the search, category and company, never the status, and never reach into another workspace", async () => {
    const a = await makeVaultUser("vault-counts-a", [["vault", "READ"]]);
    const b = await makeVaultUser("vault-counts-b", [["vault", "READ"]]);
    try {
      const fileA = await makeFile(a.workspaceId);
      const base = { workspaceId: a.workspaceId, fileId: fileA.id, documentType: "Other", originalFileName: "x.pdf" };
      const orchidCompany = await db.company.create({ data: { workspaceId: a.workspaceId, uen: "201912345K", name: "Orchid Supplies" } });
      const lantern = await db.document.create({ data: { ...base, fileName: "lantern-invoice.pdf", category: "ACCOUNTS_PAYABLE", companyId: a.company.id } });
      const orchid = await db.document.create({ data: { ...base, fileName: "orchid-minutes.pdf", category: "CORPORATE_SECRETARIAL", companyId: orchidCompany.id } });
      // A document with no processing record is listed as pending review, and so is counted there.
      const bare = await db.document.create({ data: { ...base, fileName: "lantern-bare.pdf", category: "ACCOUNTS_PAYABLE", companyId: a.company.id } });
      await db.processingDocument.create({ data: { workspaceId: a.workspaceId, documentId: lantern.id, pipelineStatus: "QUEUED" } });
      await db.processingDocument.create({ data: { workspaceId: a.workspaceId, documentId: orchid.id, pipelineStatus: "QUEUED" } });
      await db.vaultFinancialExtraction.create({ data: { workspaceId: a.workspaceId, documentId: lantern.id, reviewStatus: "APPROVED" } });
      // Another workspace holds a document with the same words; it must never be counted here.
      const fileB = await makeFile(b.workspaceId);
      await db.document.create({
        data: { workspaceId: b.workspaceId, fileId: fileB.id, documentType: "Other", originalFileName: "x.pdf", fileName: "lantern-elsewhere.pdf", category: "ACCOUNTS_PAYABLE" },
      });

      const everything = await listVaultDocuments(a.ctx, { withCounts: true });
      expect(everything.counts.all).toBe(3);
      expect(everything.counts.queued).toBe(2);
      expect(everything.counts.review).toBe(1);
      expect(everything.counts.approved).toBe(1);
      expect(bare.id).toBeTruthy();

      const searched = await listVaultDocuments(a.ctx, { withCounts: true, q: "lantern" });
      expect(searched.total).toBe(2);
      expect(searched.counts.all).toBe(2);
      expect(searched.counts.queued).toBe(1);
      expect(searched.counts.review).toBe(1);
      expect(searched.counts.approved).toBe(1);

      const none = await listVaultDocuments(a.ctx, { withCounts: true, q: "zzqqxx" });
      expect(none.counts.all).toBe(0);
      expect(none.counts.approved).toBe(0);

      const category = await listVaultDocuments(a.ctx, { withCounts: true, category: "CORPORATE_SECRETARIAL" });
      expect(category.counts.all).toBe(1);

      const company = await listVaultDocuments(a.ctx, { withCounts: true, companyId: orchidCompany.id });
      expect(company.counts.all).toBe(1);
      expect(company.counts.queued).toBe(1);
      expect(company.counts.approved).toBe(0);

      // Choosing a status tile does not change the counts on the tiles.
      const failedOnly = await listVaultDocuments(a.ctx, { withCounts: true, q: "lantern", status: "failed" });
      expect(failedOnly.total).toBe(0);
      expect(failedOnly.counts.queued).toBe(1);

      // A caller that does not show the tiles can skip them.
      expect((await listVaultDocuments(a.ctx, { withCounts: false })).counts.all).toBe(0);
      // Counts are opt-in: a caller that does not ask for them gets zeros.
      expect((await listVaultDocuments(a.ctx, {})).counts.all).toBe(0);

      // The other workspace sees only its own document.
      const other = await listVaultDocuments(b.ctx, { withCounts: true, q: "lantern" });
      expect(other.counts.all).toBe(1);
      expect(other.rows.map((row) => row.fileName)).toEqual(["lantern-elsewhere.pdf"]);
    } finally {
      await deleteTestWorkspace(db, a.workspaceId);
      await deleteTestWorkspace(db, b.workspaceId);
    }
  });

  it("searches the text inside pages only from two characters", async () => {
    const a = await makeVaultUser("vault-min-search", [["vault", "READ"]]);
    try {
      const file = await makeFile(a.workspaceId);
      const doc = await db.document.create({ data: { workspaceId: a.workspaceId, fileId: file.id, documentType: "Other", originalFileName: "x.pdf", fileName: "ledger.pdf" } });
      const processing = await db.processingDocument.create({ data: { workspaceId: a.workspaceId, documentId: doc.id, pipelineStatus: "QUEUED" } });
      await db.documentPage.create({ data: { workspaceId: a.workspaceId, processingDocumentId: processing.id, pageNumber: 1, widthPx: 100, heightPx: 100, text: "zebra stripes" } });
      expect((await listVaultDocuments(a.ctx, { withCounts: true, q: "zebra" })).total).toBe(1);
      expect((await listVaultDocuments(a.ctx, { withCounts: true, q: "z" })).total).toBe(0);
      expect((await listVaultDocuments(a.ctx, { withCounts: true, q: "ze" })).total).toBe(1);
    } finally {
      await deleteTestWorkspace(db, a.workspaceId);
    }
  });
});
