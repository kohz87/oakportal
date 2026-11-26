import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { archiveGeneratedDocument } from "@/server/generation/archive-generated-document";
import { listDocumentEnvelopes } from "@/server/generation/list-document-envelopes";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { unarchiveGeneratedDocument } from "@/server/generation/unarchive-generated-document";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const created: string[] = [];

const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["esigning", "READ"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const doc = await db.generatedDocument.create({
    data: { workspaceId: ws.id, title: "Notice of AGM_Kopi Lane Holdings", content: "", status: "FINALIZED", createdById: user.id },
  });
  return { ws, user, ctx, doc };
}

describe("generated document management", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("renames, archives, hides from the default list and unarchives to the earlier status", async () => {
    const { ctx, doc } = await tenant("gen-manage");
    await renameGeneratedDocument(ctx, { documentId: doc.id, title: "AGM notice 2026" });
    await expect(renameGeneratedDocument(ctx, { documentId: doc.id, title: "  " })).rejects.toBeInstanceOf(ValidationError);
    await archiveGeneratedDocument(ctx, { documentId: doc.id });
    await expect(archiveGeneratedDocument(ctx, { documentId: doc.id })).rejects.toBeInstanceOf(ConflictError);
    expect(await listGeneratedDocuments(ctx, {})).toHaveLength(0);
    const archived = await listGeneratedDocuments(ctx, { status: "ARCHIVED" });
    expect(archived.map((row) => row.title)).toEqual(["AGM notice 2026"]);
    const back = await unarchiveGeneratedDocument(ctx, { documentId: doc.id });
    expect(back.status).toBe("FINALIZED");
    expect(await listGeneratedDocuments(ctx, {})).toHaveLength(1);
    const audits = await db.auditLog.findMany({ where: { workspaceId: ctx.workspaceId, resourceId: doc.id } });
    expect(audits.map((row) => row.action).sort()).toEqual(["DOCUMENT_ARCHIVED", "DOCUMENT_RENAMED", "DOCUMENT_UNARCHIVED"]);
  });

  it("lists only the envelopes made from this document and needs e-signing read", async () => {
    const { ws, user, ctx, doc } = await tenant("gen-envelopes");
    const other = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Other", content: "", createdById: user.id },
    });
    const make = async (title: string, generatedDocumentId: string, certificateId: string) => {
      const envelope = await db.esigningEnvelope.create({
        data: { workspaceId: ws.id, createdById: user.id, title, certificateId },
      });
      await db.esigningEnvelopeDocument.create({
        data: {
          workspaceId: ws.id, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId,
          fileName: title + ".pdf", originalHash: "x", pageCount: 1, sortOrder: 0, fileSize: 10,
        },
      });
    };
    await make("AGM notice for signing", doc.id, "cert-" + uniqueSuffix());
    await make("Unrelated", other.id, "cert-" + uniqueSuffix());
    const rows = await listDocumentEnvelopes(ctx, { documentId: doc.id });
    expect(rows.map((row) => row.title)).toEqual(["AGM notice for signing"]);
    const noSign = await tenant("gen-envelopes-denied", [["generation", "READ"]]);
    await expect(listDocumentEnvelopes(noSign.ctx, { documentId: noSign.doc.id })).rejects.toBeInstanceOf(PermissionError);
  });
});
