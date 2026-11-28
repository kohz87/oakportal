import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { fileVaultDocumentWithoutReading } from "@/server/vault/file-vault-document-without-reading";
import { moveVaultDocumentBackToReview } from "@/server/vault/move-vault-document-back-to-review";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { loadVaultStatusCounts } from "@/server/vault/load-vault-status-counts";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { versionOf } from "./helpers/version-of";

let storageDir: string;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-vault-moveback-"));
  process.env.STORAGE_PATH = storageDir;
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["vault", "APPROVE"]];

async function filedDoc(ctx: Parameters<typeof uploadVaultDocument>[0], name: string) {
  const bytes = await makePdfBytes([name]);
  const row = await uploadVaultDocument(ctx, { file: { name, type: "", bytes }, companyId: null, category: null, source: "STAFF" });
  const documentId = row.documentId as string;
  await fileVaultDocumentWithoutReading(ctx, { documentId });
  return documentId;
}

async function statusOf(documentId: string) {
  return (await db.processingDocument.findFirstOrThrow({ where: { documentId } })).pipelineStatus;
}

describe("move a filed-not-read document back to review", () => {
  it("returns it to pending review with an audit row and a history event", async () => {
    const { ctx, workspaceId } = await makeVaultUser("moveback-a", GRANTS);
    const documentId = await filedDoc(ctx, "resolution.pdf");
    await moveVaultDocumentBackToReview(ctx, { documentId });
    expect(await statusOf(documentId)).toBe("EXTRACTION_DONE");
    const counts = await loadVaultStatusCounts(ctx);
    expect(counts.review).toBe(1);
    expect(counts.filed).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId, action: "DOCUMENT_MOVED_BACK_TO_REVIEW" } })).toBe(1);
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId } });
    const events = await db.documentStateEvent.findMany({ where: { processingDocumentId: processing.id, eventType: "MOVED_BACK_TO_REVIEW" } });
    expect(events).toHaveLength(1);
    // Doing it again is harmless
    await moveVaultDocumentBackToReview(ctx, { documentId });
    expect(await db.auditLog.count({ where: { workspaceId, action: "DOCUMENT_MOVED_BACK_TO_REVIEW" } })).toBe(1);
  });

  it("records one history event and one audit row when two people move it back at once", async () => {
    const { ctx, workspaceId } = await makeVaultUser("moveback-race", GRANTS);
    const documentId = await filedDoc(ctx, "race.pdf");
    await Promise.all([moveVaultDocumentBackToReview(ctx, { documentId }), moveVaultDocumentBackToReview(ctx, { documentId })]);
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId } });
    expect(await db.documentStateEvent.count({ where: { processingDocumentId: processing.id, eventType: "MOVED_BACK_TO_REVIEW" } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId, action: "DOCUMENT_MOVED_BACK_TO_REVIEW" } })).toBe(1);
  });

  it("needs approve permission and refuses a document that is not filed", async () => {
    const { ctx } = await makeVaultUser("moveback-b", GRANTS);
    const documentId = await filedDoc(ctx, "certificate.pdf");
    const { ctx: noApprove } = await makeVaultUser("moveback-c", [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"]]);
    const other = await filedDoc(ctx, "other.pdf");
    await expect(moveVaultDocumentBackToReview(noApprove, { documentId: other })).rejects.toBeInstanceOf(PermissionError);
    await expect(moveVaultDocumentBackToReview({ ...ctx, actor: "agent", channel: "mcp" }, { documentId })).rejects.toBeInstanceOf(PermissionError);
    const pendingBytes = await makePdfBytes(["pending.pdf"]);
    const pending = await uploadVaultDocument(ctx, { file: { name: "pending.pdf", type: "", bytes: pendingBytes }, companyId: null, category: null, source: "STAFF" });
    await expect(moveVaultDocumentBackToReview(ctx, { documentId: pending.documentId as string })).resolves.toBeTruthy();
    await db.processingDocument.updateMany({ where: { documentId: pending.documentId as string }, data: { pipelineStatus: "FAILED_PERMANENT" } });
    await expect(moveVaultDocumentBackToReview(ctx, { documentId: pending.documentId as string })).rejects.toBeInstanceOf(ConflictError);
  });

  it("leaves FILED_NOT_READ when a financial reading is saved later", async () => {
    const { ctx } = await makeVaultUser("moveback-d", GRANTS);
    const documentId = await filedDoc(ctx, "late-invoice.pdf");
    expect(await statusOf(documentId)).toBe("FILED_NOT_READ");
    await updateFinancialExtraction(ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), vendorName: "Harbourline Logistics", total: "18.00" });
    expect(await statusOf(documentId)).toBe("EXTRACTION_DONE");
  });
});
