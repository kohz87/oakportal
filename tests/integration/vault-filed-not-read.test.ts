import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { fileVaultDocumentWithoutReading } from "@/server/vault/file-vault-document-without-reading";
import { loadVaultStatusCounts } from "@/server/vault/load-vault-status-counts";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-vault-filed-"));
  process.env.STORAGE_PATH = storageDir;
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

async function pendingDoc(ctx: Parameters<typeof uploadVaultDocument>[0], name: string) {
  const bytes = await makePdfBytes([name]);
  const row = await uploadVaultDocument(ctx, { file: { name, type: "", bytes }, companyId: null, category: null, source: "STAFF" });
  return row.documentId as string;
}

describe("file a vault document without reading", () => {
  it("moves a pending document to Filed, not read, audits it and leaves the pending count", async () => {
    const { ctx, workspaceId } = await makeVaultUser("filed-a", [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["vault", "APPROVE"]]);
    const documentId = await pendingDoc(ctx, "board-resolution.pdf");
    const before = await loadVaultStatusCounts(ctx);
    expect(before.review).toBe(1);
    await fileVaultDocumentWithoutReading(ctx, { documentId });
    const after = await loadVaultStatusCounts(ctx);
    expect(after.review).toBe(0);
    expect(after.filed).toBe(1);
    expect(after.all).toBe(1);
    const filed = await listVaultDocuments(ctx, { status: "filed" });
    expect(filed.rows.map((r) => r.id)).toEqual([documentId]);
    const audit = await db.auditLog.findMany({ where: { workspaceId, action: "DOCUMENT_FILED_NOT_READ" } });
    expect(audit).toHaveLength(1);
    const again = await fileVaultDocumentWithoutReading(ctx, { documentId });
    expect(again.documentId).toBe(documentId);
  });

  it("records one history event and one audit row when two people file it at once", async () => {
    const { ctx, workspaceId } = await makeVaultUser("filed-race", [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["vault", "APPROVE"]]);
    const documentId = await pendingDoc(ctx, "race.pdf");
    await Promise.all([fileVaultDocumentWithoutReading(ctx, { documentId }), fileVaultDocumentWithoutReading(ctx, { documentId })]);
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId } });
    expect(await db.documentStateEvent.count({ where: { processingDocumentId: processing.id, eventType: "FILED_NOT_READ" } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId, action: "DOCUMENT_FILED_NOT_READ" } })).toBe(1);
  });

  it("needs the approve permission", async () => {
    const { ctx } = await makeVaultUser("filed-b", [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"]]);
    const documentId = await pendingDoc(ctx, "certificate.pdf");
    await expect(fileVaultDocumentWithoutReading(ctx, { documentId })).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses a document that has a financial reading", async () => {
    const { ctx, workspaceId } = await makeVaultUser("filed-c", [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["vault", "APPROVE"]]);
    const documentId = await pendingDoc(ctx, "invoice.pdf");
    await db.vaultFinancialExtraction.create({ data: { workspaceId, documentId, vendorName: "Harbourline Logistics" } });
    await expect(fileVaultDocumentWithoutReading(ctx, { documentId })).rejects.toBeInstanceOf(ConflictError);
  });
});
