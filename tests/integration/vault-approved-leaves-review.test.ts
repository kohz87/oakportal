import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db/client";
import { toQueueRow } from "@/app/(staff)/documents/vault/_lib/to-queue-row";
import { approveFinancialExtraction } from "@/server/vault/financial/approve-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadVaultStatusCounts } from "@/server/vault/load-vault-status-counts";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { versionOf } from "./helpers/version-of";

let storageDir: string;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-vault-approved-"));
  process.env.STORAGE_PATH = storageDir;
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["vault", "APPROVE"]];

type Ctx = Parameters<typeof uploadVaultDocument>[0];

async function upload(ctx: Ctx, name: string) {
  const row = await uploadVaultDocument(ctx, { file: { name, type: "", bytes: await makePdfBytes([name]) }, companyId: null, category: null, source: "STAFF" });
  return row.documentId as string;
}

async function readDocument(ctx: Ctx, documentId: string) {
  await updateFinancialExtraction(ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), vendorName: "Kopi Lane Supplies", total: "17.00" });
}

async function approve(ctx: Ctx, documentId: string) {
  await approveFinancialExtraction(ctx, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined });
}

describe("an approved reading leaves the review queue", () => {
  it("counts, filters and labels an approved file as approved", async () => {
    const { ctx } = await makeVaultUser("approved-review", GRANTS);
    const a = await upload(ctx, "receipt-a.pdf");
    const b = await upload(ctx, "receipt-b.pdf");
    const resolution = await upload(ctx, "resolution.pdf");
    await readDocument(ctx, a);
    await readDocument(ctx, b);

    const before = await loadVaultStatusCounts(ctx);
    expect(before.review).toBe(3);

    await approve(ctx, a);

    const after = await loadVaultStatusCounts(ctx);
    expect(after.review).toBe(2);
    expect(after.approved).toBe(before.approved + 1);
    expect(after.all).toBe(before.all);

    const queue = await listVaultDocuments(ctx, { status: "review", withCounts: true });
    expect(queue.total).toBe(2);
    const queueIds = queue.rows.map((row) => row.id);
    expect(queueIds).toContain(b);
    expect(queueIds).toContain(resolution);
    expect(queueIds).not.toContain(a);

    const everything = await listVaultDocuments(ctx, {});
    const rowA = everything.rows.find((row) => row.id === a)!;
    const rowB = everything.rows.find((row) => row.id === b)!;
    expect(toQueueRow(rowA).statusLabel).toBe("Approved");
    expect(toQueueRow(rowB).statusLabel).toBe("Pending review");

    const approved = await listVaultDocuments(ctx, { status: "approved" });
    expect(approved.rows.map((row) => row.id)).toEqual([a]);
  });

  it("keeps a failed file under Failed even when its reading is approved", async () => {
    const { ctx } = await makeVaultUser("approved-failed", GRANTS);
    const documentId = await upload(ctx, "failed-receipt.pdf");
    await db.processingDocument.updateMany({ where: { documentId }, data: { pipelineStatus: "FAILED_PERMANENT" } });
    await readDocument(ctx, documentId);
    await approve(ctx, documentId);

    const counts = await loadVaultStatusCounts(ctx);
    expect(counts.failed).toBe(1);
    expect(counts.review).toBe(0);

    const listed = await listVaultDocuments(ctx, {});
    const row = listed.rows.find((item) => item.id === documentId)!;
    expect(toQueueRow(row).statusLabel).toBe("Failed");
  });
});
