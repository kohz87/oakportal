import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { runBulkGeneratedDocuments } from "@/server/generation/run-bulk-generated-documents";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const created: string[] = [];
const PDF = new Uint8Array([37, 80, 68, 70]);

const GRANTS: [string, PermissionAction][] = [
  ["vault", "CREATE"],
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["generation", "DELETE"],
  ["esigning", "READ"],
  ["esigning", "CREATE"],
  ["esigning", "UPDATE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "ZZ UX TEST Reviewer" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

async function draft(t: { ws: { id: string }; user: { id: string }; ctx: ReturnType<typeof personCtx> }, title: string, status: "DRAFT" | "FINALIZED" | "ARCHIVED" = "DRAFT") {
  const file = await storeFile(t.ctx, { name: title + ".pdf", mimeType: "application/pdf", bytes: PDF });
  return db.generatedDocument.create({
    data: { workspaceId: t.ws.id, title, content: "<p>ZZ UX TEST text</p>", status, pdfFileId: file.id, createdById: t.user.id, metadata: status === "ARCHIVED" ? { archivedFrom: "DRAFT" } : {} },
  });
}

describe("bulk actions on generated documents", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("archives drafts and reports the one already archived as skipped", async () => {
    const t = await tenant("gen-bulk-archive");
    const a = await draft(t, "ZZ UX TEST A");
    const b = await draft(t, "ZZ UX TEST B");
    const c = await draft(t, "ZZ UX TEST C");
    const old = await draft(t, "ZZ UX TEST Old", "ARCHIVED");
    const outcomes = await runBulkGeneratedDocuments(t.ctx, { action: "archive", documentIds: [a.id, b.id, c.id, old.id] });
    expect(outcomes.filter((row) => row.outcome === "done")).toHaveLength(3);
    expect(outcomes.find((row) => row.id === old.id)).toMatchObject({ outcome: "skipped", reason: "already archived" });
    const audits = await db.auditLog.findMany({ where: { workspaceId: t.ws.id, action: "DOCUMENT_ARCHIVED" } });
    expect(audits).toHaveLength(3);
  });

  it("refuses the document in a sent envelope when deleting, names the envelope, and deletes the rest", async () => {
    const t = await tenant("gen-bulk-delete");
    const sent = await draft(t, "ZZ UX TEST Sent", "FINALIZED");
    const one = await draft(t, "ZZ UX TEST One", "FINALIZED");
    const two = await draft(t, "ZZ UX TEST Two", "FINALIZED");
    const envelope = await db.esigningEnvelope.create({
      data: { workspaceId: t.ws.id, createdById: t.user.id, title: "ZZ UX TEST Pack", status: "SENT", certificateId: "cert-" + uniqueSuffix() },
    });
    await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId: t.ws.id, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId: sent.id,
        fileName: "ZZ UX TEST Sent.pdf", originalHash: "x", pageCount: 1, sortOrder: 0, fileSize: 10,
      },
    });
    const outcomes = await runBulkGeneratedDocuments(t.ctx, {
      action: "delete",
      documentIds: [sent.id, one.id, two.id],
      reason: "Clearing the test set",
    });
    expect(outcomes.find((row) => row.id === sent.id)).toMatchObject({ outcome: "refused", link: { href: "/documents/esigning/" + envelope.id, label: "Open the envelope" } });
    expect(outcomes.filter((row) => row.outcome === "done").map((row) => row.id).sort()).toEqual([one.id, two.id].sort());
  });

  it("reports a finalise refused for a draft without a PDF and finalises the others", async () => {
    const t = await tenant("gen-bulk-finalise");
    const ready = await draft(t, "ZZ UX TEST Ready");
    const blank = await db.generatedDocument.create({
      data: { workspaceId: t.ws.id, title: "ZZ UX TEST Blank", content: "", status: "DRAFT", createdById: t.user.id },
    });
    const outcomes = await runBulkGeneratedDocuments(t.ctx, { action: "finalise", documentIds: [blank.id, ready.id] });
    expect(outcomes.find((row) => row.id === blank.id)).toMatchObject({ outcome: "refused", reason: "Generate the PDF before finalising." });
    expect(outcomes.find((row) => row.id === ready.id)?.outcome).toBe("done");
  });

  it("refuses another workspace's document and leaves it untouched", async () => {
    const mine = await tenant("gen-bulk-mine");
    const theirs = await tenant("gen-bulk-theirs");
    const foreign = await draft(theirs, "ZZ UX TEST Foreign");
    const outcomes = await runBulkGeneratedDocuments(mine.ctx, { action: "archive", documentIds: [foreign.id] });
    expect(outcomes).toEqual([{ id: foreign.id, title: "Unknown document", outcome: "refused", reason: "Document not found.", link: null }]);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: foreign.id } })).status).toBe("DRAFT");
  });

  it("needs the delete permission, and nothing changes without it", async () => {
    const t = await tenant("gen-bulk-noperm", [
      ["generation", "READ"],
      ["generation", "UPDATE"],
    ]);
    const doc = await draft(t, "ZZ UX TEST Keep");
    await expect(runBulkGeneratedDocuments(t.ctx, { action: "delete", documentIds: [doc.id], reason: "Try it" })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).toBeNull();
  });

  it("unarchives back to the earlier status", async () => {
    const t = await tenant("gen-bulk-unarchive");
    const doc = await draft(t, "ZZ UX TEST Back");
    await runBulkGeneratedDocuments(t.ctx, { action: "archive", documentIds: [doc.id] });
    const outcomes = await runBulkGeneratedDocuments(t.ctx, { action: "unarchive", documentIds: [doc.id] });
    expect(outcomes[0].outcome).toBe("done");
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).status).toBe("DRAFT");
  });
});
