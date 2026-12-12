import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { setEnvelopeDocumentOrder } from "@/server/esigning/set-envelope-document-order";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;

async function onePagePdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  return pdf.save();
}

// A draft with three uploaded documents, in the order they were added: Alpha, Beta, Gamma.
async function makeEnvelopeWithThree(title: string): Promise<{ envelopeId: string; ids: string[] }> {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title, companyId: staff.company.id });
  const ids: string[] = [];
  for (const name of ["Alpha.pdf", "Beta.pdf", "Gamma.pdf"]) {
    const added = await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name, bytes: await onePagePdf() } },
    });
    ids.push(added.envelopeDocumentId);
  }
  return { envelopeId, ids };
}

async function namesInOrder(envelopeId: string): Promise<string[]> {
  const view = await getEnvelope(staff.ctx, { envelopeId });
  return view.documents.map((doc) => doc.fileName);
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("esign-doc-order", [
    ["esigning", "CREATE"],
    ["esigning", "READ"],
    ["esigning", "UPDATE"],
  ]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
});

describe("setEnvelopeDocumentOrder", () => {
  it("swaps two documents and keeps the new order when the envelope is read again", async () => {
    const { envelopeId, ids } = await makeEnvelopeWithThree("Swap two");
    await setEnvelopeDocumentOrder(staff.ctx, { envelopeId, envelopeDocumentIds: [ids[1], ids[0], ids[2]] });
    expect(await namesInOrder(envelopeId)).toEqual(["Beta.pdf", "Alpha.pdf", "Gamma.pdf"]);
  });

  it("reverses three documents without a unique clash", async () => {
    const { envelopeId, ids } = await makeEnvelopeWithThree("Reverse three");
    await setEnvelopeDocumentOrder(staff.ctx, { envelopeId, envelopeDocumentIds: [ids[2], ids[1], ids[0]] });
    expect(await namesInOrder(envelopeId)).toEqual(["Gamma.pdf", "Beta.pdf", "Alpha.pdf"]);
    const rows = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { sortOrder: true } });
    expect(rows.map((row) => row.sortOrder).sort()).toEqual([0, 1, 2]);
  });

  it("writes one audit entry for a change", async () => {
    const { envelopeId, ids } = await makeEnvelopeWithThree("Audit order");
    const before = await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_DOCUMENTS_REORDERED" } });
    await setEnvelopeDocumentOrder(staff.ctx, { envelopeId, envelopeDocumentIds: [ids[2], ids[0], ids[1]] });
    const after = await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_DOCUMENTS_REORDERED" } });
    expect(after - before).toBe(1);
  });

  it("refuses an unknown id or a missing id, and changes nothing", async () => {
    const { envelopeId, ids } = await makeEnvelopeWithThree("Bad ids");
    const refusal = "The documents changed. Refresh and try again.";
    await expect(
      setEnvelopeDocumentOrder(staff.ctx, { envelopeId, envelopeDocumentIds: [ids[0], ids[1], "not-a-document"] }),
    ).rejects.toThrow(refusal);
    await expect(setEnvelopeDocumentOrder(staff.ctx, { envelopeId, envelopeDocumentIds: [ids[1], ids[0]] })).rejects.toThrow(refusal);
    expect(await namesInOrder(envelopeId)).toEqual(["Alpha.pdf", "Beta.pdf", "Gamma.pdf"]);
  });

  it("refuses a sent envelope", async () => {
    const { envelopeId, ids } = await makeEnvelopeWithThree("Sent order");
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
    await expect(
      setEnvelopeDocumentOrder(staff.ctx, { envelopeId, envelopeDocumentIds: [ids[2], ids[1], ids[0]] }),
    ).rejects.toThrow("Only a draft envelope can be changed. This one has been sent.");
  });

  it("refuses a person without esigning update", async () => {
    const { envelopeId, ids } = await makeEnvelopeWithThree("Reader order");
    const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
    const reader = await makeUser({ name: "Read Only" });
    await makeMembership(reader.id, staff.workspaceId, role.id);
    await expect(
      setEnvelopeDocumentOrder(personCtx(reader.id, staff.workspaceId, role.id), {
        envelopeId,
        envelopeDocumentIds: [ids[2], ids[1], ids[0]],
      }),
    ).rejects.toThrow("You do not have permission to update esigning.");
  });
});
