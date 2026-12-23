import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { restoreDeletedItem } from "@/server/recycle-bin/restore-deleted-item";
import { deleteGeneratedDocument } from "@/server/generation/delete-generated-document";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { loadDeleteBlockers } from "@/server/generation/load-delete-blockers";
import { getEnvelopeDocumentFile } from "@/server/esigning/get-envelope-document-file";
import { storeFile } from "@/lib/storage/store-file";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { startStageTask } from "./helpers/make-stage-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const created: string[] = [];
const PDF = new Uint8Array([37, 80, 68, 70]);

const GRANTS: [string, PermissionAction][] = [
  ["bin", "READ"],
  ["bin", "UPDATE"],
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["generation", "DELETE"],
  ["esigning", "READ"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "ZZ UX TEST Reviewer" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  return { ws, user, ctx };
}

async function makeDocument(workspaceId: string, userId: string, title: string, status: "FINALIZED" | "ARCHIVED" | "DRAFT" = "FINALIZED") {
  return db.generatedDocument.create({
    data: { workspaceId, title, content: "", status, createdById: userId, pdfFileId: null, metadata: status === "ARCHIVED" ? { archivedFrom: "FINALIZED" } : {} },
  });
}

async function linkToEnvelope(
  ws: { id: string },
  user: { id: string },
  documentId: string,
  status: "DRAFT" | "SENT" | "IN_PROGRESS" | "COMPLETED" | "VOIDED" | "DECLINED" | "EXPIRED",
  title: string,
  discarded = false,
) {
  const envelope = await db.esigningEnvelope.create({
    data: {
      workspaceId: ws.id,
      createdById: user.id,
      title,
      status,
      certificateId: "cert-" + uniqueSuffix(),
      deletedAt: discarded ? new Date() : null,
    },
  });
  const link = await db.esigningEnvelopeDocument.create({
    data: {
      workspaceId: ws.id,
      envelopeId: envelope.id,
      sourceKind: "GENERATED",
      generatedDocumentId: documentId,
      fileName: title + ".pdf",
      originalHash: "x",
      pageCount: 1,
      sortOrder: 0,
      fileSize: 10,
    },
  });
  return { envelope, link };
}

describe("delete a generated document", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("moves finalised and archived documents to the bin and restores them with the same status", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-bin");
    const final = await makeDocument(ws.id, user.id, "ZZ UX TEST Notice A");
    const archived = await makeDocument(ws.id, user.id, "ZZ UX TEST Notice B", "ARCHIVED");
    await deleteGeneratedDocument(ctx, { documentId: final.id, reason: "Sent in error" });
    await deleteGeneratedDocument(ctx, { documentId: archived.id, reason: "Duplicate copy" });
    expect(await listGeneratedDocuments(ctx, {})).toHaveLength(0);
    expect(await listGeneratedDocuments(ctx, { status: "ARCHIVED" })).toHaveLength(0);
    const bin = await listDeletedItems(ctx);
    const listed = bin.items.filter((item) => item.kind === "generated");
    expect(listed.map((item) => item.label).sort()).toEqual(["ZZ UX TEST Notice A", "ZZ UX TEST Notice B"]);
    expect(listed.every((item) => item.deletedByName === "ZZ UX TEST Reviewer")).toBe(true);
    const audits = await db.auditLog.findMany({ where: { workspaceId: ws.id, action: "GENERATED_DOCUMENT_DELETED", resourceId: final.id } });
    expect(audits).toHaveLength(1);
    expect(JSON.stringify(audits[0].after)).toContain("Sent in error");
    await restoreDeletedItem(ctx, { kind: "generated", id: archived.id });
    const back = await db.generatedDocument.findUniqueOrThrow({ where: { id: archived.id } });
    expect(back.status).toBe("ARCHIVED");
    expect(back.deletedAt).toBeNull();
  });

  it.each([
    ["SENT", 'Used by the envelope "ZZ UX TEST Pack", which is sent.'],
    ["IN_PROGRESS", 'Used by the envelope "ZZ UX TEST Pack", which is in progress.'],
    ["COMPLETED", 'Used by the envelope "ZZ UX TEST Pack", which is completed.'],
    ["DRAFT", 'Used by the draft envelope "ZZ UX TEST Pack". Remove it from that draft first.'],
  ] as const)("refuses a document in a %s envelope and names the envelope", async (status, reason) => {
    const { ws, user, ctx } = await tenant("gen-delete-refuse-" + status.toLowerCase());
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    const { envelope } = await linkToEnvelope(ws, user, doc.id, status, "ZZ UX TEST Pack");
    await expect(deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Clear it" })).rejects.toThrow(reason);
    await expect(deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Clear it" })).rejects.toBeInstanceOf(ConflictError);
    const blocker = (await loadDeleteBlockers(ctx, [doc.id])).get(doc.id);
    expect(blocker?.link?.href).toBe("/documents/esigning/" + envelope.id);
    const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(row.deletedAt).toBeNull();
  });

  it.each(["VOIDED", "DECLINED", "EXPIRED"] as const)("allows a document in a %s envelope", async (status) => {
    const { ws, user, ctx } = await tenant("gen-delete-allow-" + status.toLowerCase());
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    await linkToEnvelope(ws, user, doc.id, status, "ZZ UX TEST Pack");
    await deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Envelope is closed" });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).not.toBeNull();
  });

  it("allows a document whose draft envelope was discarded", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-discarded");
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    await linkToEnvelope(ws, user, doc.id, "DRAFT", "ZZ UX TEST Pack", true);
    await deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Draft was discarded" });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).not.toBeNull();
  });

  it("still serves the PDF of a deleted document inside a voided envelope", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-pdf");
    const file = await storeFile(ctx, { name: "ZZ UX TEST Letter.pdf", mimeType: "application/pdf", bytes: PDF });
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    await db.generatedDocument.update({ where: { id: doc.id }, data: { pdfFileId: file.id } });
    const { envelope, link } = await linkToEnvelope(ws, user, doc.id, "VOIDED", "ZZ UX TEST Pack");
    // As adding it to the envelope notes it.
    await db.esigningEnvelopeDocument.update({ where: { id: link.id }, data: { originalHash: file.sha256 } });
    await deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Envelope is closed" });
    const served = await getEnvelopeDocumentFile(ctx, { envelopeId: envelope.id, envelopeDocumentId: link.id });
    expect(Array.from(served.bytes)).toEqual(Array.from(PDF));
  });

  it("refuses a document a service agreement uses", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-agreement");
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "202600001K", name: "ZZ UX TEST Holdings Pte Ltd" } });
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Agreement letter");
    await db.serviceAgreement.create({
      data: {
        workspaceId: ws.id, generatedDocumentId: doc.id, primaryCompanyId: company.id, agreementDate: new Date("2026-11-25"),
        authorizedRepresentativeSnapshots: [], signerContactIds: [],
      },
    });
    await expect(deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Agreement uses it" })).rejects.toThrow(
      "Used by a service agreement, so it cannot be deleted.",
    );
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).toBeNull();
  });

  it("needs the delete permission, refuses agents and a too-short reason", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-perm", [
      ["generation", "READ"],
      ["generation", "UPDATE"],
    ]);
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    await expect(deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "No delete" })).rejects.toBeInstanceOf(PermissionError);
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, userId: null, roleId: null };
    await expect(deleteGeneratedDocument(agent, { documentId: doc.id, reason: "Agent" })).rejects.toThrow();
    const withDelete = await tenant("gen-delete-reason", GRANTS);
    const other = await makeDocument(withDelete.ws.id, withDelete.user.id, "ZZ UX TEST Letter");
    await expect(deleteGeneratedDocument(withDelete.ctx, { documentId: other.id, reason: "x" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("closes a waiting SharePoint filing of the deleted document", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-filing");
    const connector = await makeSharePointConnector(ws.id);
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    const source = await storeFile(ctx, { name: "ZZ UX TEST Letter.pdf", mimeType: "application/pdf", bytes: PDF });
    const filing = await db.esigningSharePointFiling.create({
      data: {
        workspaceId: ws.id,
        generatedDocumentId: doc.id,
        generatedRevision: 0,
        sourceStoredFileId: source.id,
        connectorId: connector.id,
        destinationKind: "INTENDED",
        documentTitleSnapshot: "ZZ UX TEST Letter",
        routingReason: "NO_TEMPLATE_PATH",
        configVersion: 1,
        orphanDriveId: "d",
        orphanFolderItemId: "f",
        status: "PENDING",
      },
    });
    await deleteGeneratedDocument(ctx, { documentId: doc.id, reason: "Filing not needed" });
    const after = await db.esigningSharePointFiling.findUniqueOrThrow({ where: { id: filing.id } });
    expect(after.resolvedAt).not.toBeNull();
  });

  it("without e-signing read the blocker names no envelope", async () => {
    const { ws, user, ctx } = await tenant("gen-delete-hidden", [["generation", "READ"]]);
    const doc = await makeDocument(ws.id, user.id, "ZZ UX TEST Letter");
    await linkToEnvelope(ws, user, doc.id, "SENT", "ZZ UX TEST Pack");
    const blocker = (await loadDeleteBlockers(ctx, [doc.id])).get(doc.id);
    expect(blocker).toEqual({ reason: "Used by an envelope, which is sent.", link: null });
  });

  it("refuses a document that is the result of a task stage, and names the task", async () => {
    const env = await makeStageWorkspace("gen-delete-task", [["generation", "READ"], ["generation", "DELETE"]]);
    created.push(env.ws.id);
    const { taskId, stageId } = await startStageTask(env, { name: "ZZ UX TEST Draft letter", actionType: "MANUAL" });
    const doc = await makeDocument(env.ws.id, env.user.id, "ZZ UX TEST Letter");
    await db.taskStageOutcome.create({ data: { workspaceId: env.ws.id, taskStageId: stageId, type: "GENERATED_DOCUMENT", generatedDocumentId: doc.id } });
    await expect(deleteGeneratedDocument(env.ctx, { documentId: doc.id, reason: "Task uses it" })).rejects.toThrow(
      'It is the result of a stage in the task "ZZ UX TEST Draft letter for Kopi Lane".',
    );
    const blocker = (await loadDeleteBlockers(env.ctx, [doc.id])).get(doc.id);
    expect(blocker?.link).toEqual({ href: "/tasks/" + taskId, label: "Open the task" });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).toBeNull();
    await db.task.update({ where: { id: taskId }, data: { deletedAt: new Date() } });
    await deleteGeneratedDocument(env.ctx, { documentId: doc.id, reason: "The task is gone" });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).not.toBeNull();
  });
});
