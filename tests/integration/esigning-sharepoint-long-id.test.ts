import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { INTERNAL_ID_MESSAGE } from "@/lib/validation/internal-id";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

const workspaces: string[] = [];

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// SharePoint library and item IDs are longer than 64 characters; the server must keep them whole.
describe("long SharePoint IDs", () => {
  it("stores a library ID of 66 characters and an item ID unchanged", async () => {
    const staff = await makeVaultUser("long-id-ok", [["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["companies", "READ"]]);
    workspaces.push(staff.workspaceId);
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Long ids", companyId: staff.company.id });
    const driveId = "b!" + "x".repeat(64);
    const itemId = "01" + "Y".repeat(64);
    expect(driveId).toHaveLength(66);
    const file = { name: "Made up.pdf", bytes: await makePdfBytes(["Made-up long id"]) };
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "SHAREPOINT", driveId, itemId, file } });
    const row = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { id: added.envelopeDocumentId } });
    expect(row).toMatchObject({ sharePointDriveId: driveId, sharePointItemId: itemId });
  });

  it("refuses a 600-character library ID with the plain sentence only", async () => {
    const staff = await makeVaultUser("long-id-no", [["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["companies", "READ"]]);
    workspaces.push(staff.workspaceId);
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Too long", companyId: staff.company.id });
    const file = { name: "Made up.pdf", bytes: await makePdfBytes(["Made-up"]) };
    const attempt = addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "SHAREPOINT", driveId: "x".repeat(600), itemId: "01", file } });
    await expect(attempt).rejects.toThrow(INTERNAL_ID_MESSAGE);
    await expect(attempt).rejects.not.toThrow(/characters|driveId/);
  });
});
