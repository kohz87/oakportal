import "./load-test-env";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { readStoredFile } from "@/lib/storage/read-file";
import { splitVaultDocument } from "@/server/vault/split/split-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRealPng } from "./helpers/make-real-png";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { makeRole } from "./helpers/make-role";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  user = await makeVaultUser("vault-split", [
    ["vault", "CREATE"],
    ["vault", "READ"],
    ["vault", "UPDATE"],
  ]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function upload(name: string, bytes: Uint8Array, type = "application/pdf") {
  const result = await uploadVaultDocument(user.ctx, {
    file: { name, type, bytes },
    companyId: user.company.id,
    category: "ACCOUNTS_PAYABLE",
    source: "STAFF",
  });
  return result.documentId;
}

describe("splitVaultDocument", () => {
  it("splits a 4-page PDF into 2 + 2 and marks the original", async () => {
    const id = await upload("Harbourline bundle.pdf", await makePdfBytes(["Invoice one p1", "Invoice one p2", "Invoice two p1", "Invoice two p2"]));
    const uploaded = await db.document.findFirstOrThrow({ where: { id } });
    const uploadedProcessing = await db.processingDocument.findFirstOrThrow({ where: { documentId: id } });
    const result = await splitVaultDocument(user.ctx, { documentId: id, ranges: [{ from: 1, to: 2 }, { from: 3, to: 4 }] });
    expect(result.partIds).toHaveLength(2);
    for (const [index, partId] of result.partIds.entries()) {
      const part = await db.document.findFirstOrThrow({ where: { id: partId }, include: { file: true } });
      expect(part.companyId).toBe(user.company.id);
      expect(part.category).toBe("ACCOUNTS_PAYABLE");
      expect(part.fileName).toBe("Harbourline bundle (pages " + (index === 0 ? "1-2" : "3-4") + ").pdf");
      expect(part.extractionStatus).toBe("PENDING");
      expect(part.extractionStatus).toBe(uploaded.extractionStatus);
      const stored = await readStoredFile(user.ctx, part.fileId);
      expect((await PDFDocument.load(stored.bytes)).getPageCount()).toBe(2);
      const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: partId }, include: { pages: { orderBy: { pageNumber: "asc" } } } });
      expect(processing.pageCount).toBe(2);
      expect(processing.pipelineStatus).toBe("EXTRACTION_DONE");
      expect(processing.pipelineStatus).toBe(uploadedProcessing.pipelineStatus);
      expect(processing.canRetry).toBe(uploadedProcessing.canRetry);
      expect(processing.pages.map((page) => page.pageNumber)).toEqual([1, 2]);
    }
    const original = await db.processingDocument.findFirstOrThrow({ where: { documentId: id } });
    expect(original.pipelineStatus).toBe("SPLIT_DONE");
    expect(await db.documentLink.count({ where: { sourceDocumentId: original.id } })).toBe(2);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: user.workspaceId, action: "DOCUMENT_SPLIT", resourceId: id } });
    expect(audit?.summary).toContain("into 2 documents");
    await expect(splitVaultDocument(user.ctx, { documentId: id, ranges: [{ from: 1, to: 2 }, { from: 3, to: 4 }] })).rejects.toThrow(ConflictError);
  });

  it("refuses a document that is not a PDF", async () => {
    const id = await upload("Photo.png", makeRealPng(120, 80), "image/png");
    await expect(splitVaultDocument(user.ctx, { documentId: id, ranges: [{ from: 1, to: 1 }, { from: 2, to: 2 }] })).rejects.toThrow(ValidationError);
  });

  it("refuses ranges that overlap or run past the last page, and stores nothing", async () => {
    const id = await upload("Three pages.pdf", await makePdfBytes(["a", "b", "c"]));
    const before = await db.storedFile.count({ where: { workspaceId: user.workspaceId } });
    await expect(splitVaultDocument(user.ctx, { documentId: id, ranges: [{ from: 1, to: 2 }, { from: 2, to: 3 }] })).rejects.toThrow(ValidationError);
    await expect(splitVaultDocument(user.ctx, { documentId: id, ranges: [{ from: 1, to: 2 }, { from: 3, to: 4 }] })).rejects.toThrow(ValidationError);
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(before);
  });

  it("refuses a person without vault update", async () => {
    const id = await upload("Read only test.pdf", await makePdfBytes(["a", "b"]));
    const role = await makeRole(user.workspaceId, [["vault", "READ"], ["vault", "CREATE"]]);
    const other = await makeUser({ name: "Ravi Nair" });
    await makeMembership(other.id, user.workspaceId, role.id);
    const ctx = personCtx(other.id, user.workspaceId, role.id);
    await expect(splitVaultDocument(ctx, { documentId: id, ranges: [{ from: 1, to: 1 }, { from: 2, to: 2 }] })).rejects.toThrow(PermissionError);
    expect((await db.processingDocument.findFirstOrThrow({ where: { documentId: id } })).pipelineStatus).not.toBe("SPLIT_DONE");
  });
});
