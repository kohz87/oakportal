import "./load-test-env";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"]];
const workspaces: string[] = [];

beforeAll(() => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.example.com";
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// The documents step no longer shows a hint about signature fields, so the check on sending is what stops a document with none.
describe("sending an envelope whose document has no signature field", () => {
  it("is refused, names that document and not the signer, and leaves the envelope a draft with nothing sent", async () => {
    const staff = await makeVaultUser("esign-nosig", GRANTS);
    workspaces.push(staff.workspaceId);
    const ctx = staff.ctx;
    const { envelopeId } = await createEnvelopeDraft(ctx, { title: "ZZ UX TEST letter", companyId: staff.company.id });
    const file = async (name: string) => {
      const doc = await PDFDocument.create();
      doc.addPage([595, 842]);
      return (await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "UPLOAD", file: { name, bytes: await doc.save() } }, visibility: "EVERYONE" })).envelopeDocumentId;
    };
    const withSignature = await file("ZZ UX TEST signed one.pdf");
    const without = await file("ZZ UX TEST bare one.pdf");
    const set = await setEnvelopeRecipients(ctx, {
      envelopeId,
      signingOrder: "PARALLEL",
      recipients: [{ name: "ZZ UX TEST Signer", email: "signer@example.com", type: "SIGNER", documentIds: [withSignature, without] }],
    });
    // The signer has a signature field on the first document only, so the one thing missing is the second document's.
    await setEnvelopeFields(ctx, {
      envelopeId,
      fields: [{ envelopeDocumentId: withSignature, recipientId: set.recipients[0]!.id, type: "SIGNATURE", page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.05 }],
    });
    await setEnvelopeDelivery(ctx, {
      envelopeId,
      deliveryMethod: "SHARE_LINK",
      expiresAt: null,
      remindersEnabled: false,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      attachCertificate: true,
      saveToSharePoint: false,
    });
    const refused = await sendEnvelope(ctx, { envelopeId }).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(ValidationError);
    const said = JSON.stringify((refused as ValidationError).fieldErrors);
    expect(said).toContain("ZZ UX TEST bare one.pdf needs a signature field.");
    expect(said).not.toContain("signed one.pdf needs");
    expect(said).not.toContain("ZZ UX TEST Signer needs");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
    expect(await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
  }, 120_000);
});
