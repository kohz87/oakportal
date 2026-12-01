import "./load-test-env";
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import { db } from "@/lib/db/client";
import { getVaultDocument } from "@/server/vault/get-vault-document";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import type { PipelineStatus } from "@/generated/prisma/enums";
import { makeVaultUser } from "./helpers/make-vault-user";

describe("vault status: cards, filter, row and file page agree", () => {
  it("counts, filters, lists and opens a document with no processing record as the same state", async () => {
    const { ctx, workspaceId } = await makeVaultUser("status-agree", [["vault", "READ"]]);
    const file = await db.storedFile.create({
      data: { workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "1".repeat(64) },
    });
    const base = { workspaceId, fileId: file.id, documentType: "Other", originalFileName: "x.pdf" };
    const bare = await db.document.create({ data: { ...base, fileName: "no-record.pdf" } });
    const queued = await db.document.create({ data: { ...base, fileName: "really-queued.pdf" } });
    await db.processingDocument.create({ data: { workspaceId, documentId: queued.id, pipelineStatus: "QUEUED" } });

    const all = await listVaultDocuments(ctx, { withCounts: true });
    const labelOf = (id: string) => queueStatusLabel(all.rows.find((r) => r.id === id)!.pipelineStatus as PipelineStatus);
    expect(labelOf(queued.id)).toBe("Queued");
    expect(labelOf(bare.id)).toBe("Pending review");

    // Cards equal what the filters list.
    for (const key of ["queued", "review", "processing", "filed", "failed"] as const) {
      const filtered = await listVaultDocuments(ctx, { withCounts: true, status: key });
      expect(all.counts[key], key).toBe(filtered.total);
    }
    expect(all.counts.queued).toBe(1);
    expect(all.counts.review).toBe(1);
    expect((await listVaultDocuments(ctx, { withCounts: true, status: "review" })).rows.map((r) => r.id)).toEqual([bare.id]);

    // The file page shows the word the row showed (opening creates the missing record).
    const opened = await getVaultDocument(ctx, bare.id);
    expect(queueStatusLabel(opened.processing.pipelineStatus as PipelineStatus)).toBe("Pending review");
    const after = await listVaultDocuments(ctx, { withCounts: true });
    expect(after.counts.review).toBe(1);
  });
});
