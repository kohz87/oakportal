import "./load-test-env";
import { randomBytes } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadFormPreview } from "@/app/(staff)/preview/_lib/load-form-preview";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { getRequest } from "@/server/requests/get-request";
import { loadPublicRequest } from "@/server/requests/public/load-public-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"],
  ["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
  ["forms", "READ"],
];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let nobody: ReturnType<typeof personCtx>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://preview.example.test";
  staff = await makeVaultUser("preview-client", GRANTS);
  const role = await makeRole(staff.workspaceId, [["tasks", "READ"]]);
  nobody = personCtx(staff.userId, staff.workspaceId, role.id);
});

afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  await deleteTestWorkspace(db, staff.workspaceId);
});

// Everything a client opening a link could leave behind: audit rows, queued mail, signing events and request open stamps.
async function writes() {
  const where = { workspaceId: staff.workspaceId };
  const [audit, mail, signingEvents, opened, consents] = await Promise.all([
    db.auditLog.count({ where }),
    db.outboxEmail.count({ where }),
    db.esigningEnvelopeEvent.count({ where }),
    db.clientRequest.count({ where: { ...where, openedAt: { not: null } } }),
    db.esigningEnvelopeRecipient.count({ where: { ...where, consentedAt: { not: null } } }),
  ]);
  return { audit, mail, signingEvents, opened, consents };
}

async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  return doc.save();
}

describe("preview as client writes nothing", () => {
  it("shows a sent document request without recording an open, a view or a mail", async () => {
    const contact = await db.contact.create({
      data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
    });
    await db.companyContact.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" },
    });
    await db.contactDetail.create({
      data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
    });
    const created = await createDocumentRequest(staff.ctx, {
      companyId: staff.company.id, message: "For the year-end review.", dueDate: null, reminderIntervalDays: 3,
      recipientContactIds: [contact.id], items: ["Bank statement"],
    });
    await sendDocumentRequest(staff.ctx, created.id);
    const before = await writes();

    await getRequest(staff.ctx, created.id);
    const view = await loadPublicRequest(makeClientLinkCtx(staff.workspaceId, "Preview", created.id));
    expect(view.items.map((item) => item.title)).toEqual(["Bank statement"]);
    expect(await writes()).toEqual(before);
  });

  it("shows a signing page without consent, events, mail or a changed recipient", async () => {
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Engagement letter 2026", companyId: staff.company.id });
    const added = await addEnvelopeDocument(staff.ctx, {
      envelopeId, source: { kind: "UPLOAD", file: { name: "Engagement letter.pdf", bytes: await pdf() } }, visibility: "EVERYONE",
    });
    const set = await setEnvelopeRecipients(staff.ctx, {
      envelopeId, signingOrder: "PARALLEL",
      recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopilane.example", type: "SIGNER", documentIds: [added.envelopeDocumentId] }],
    });
    await autoPlaceSignatureFields(staff.ctx, { envelopeId });
    await setEnvelopeDelivery(staff.ctx, {
      envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true,
      copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false,
    });
    await sendEnvelope(staff.ctx, { envelopeId });
    const signer = set.recipients[0]!;
    const before = await writes();
    const recipientBefore = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: signer.id } });

    const envelope = await getEnvelope(staff.ctx, { envelopeId });
    expect(envelope.recipients).toHaveLength(1);
    const session = await loadSigningSession(publicSigningCtx(staff.workspaceId, "Preview", signer.id), {
      recipientId: signer.id, accessVerified: true, now: new Date(),
    });
    expect(session.recipient.consentedAt).toBeNull();
    expect(await writes()).toEqual(before);
    expect(await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: signer.id } })).toEqual(recipientBefore);
  });

  it("shows a draft form without saving a draft, a view or a submission", async () => {
    const form = await db.form.create({
      data: {
        workspaceId: staff.workspaceId, title: "Harbourline Logistics onboarding", slug: "hl-" + randomBytes(4).toString("hex"),
        publicId: "hl-" + randomBytes(6).toString("hex"), status: "DRAFT",
      },
    });
    const before = await writes();
    const draftsBefore = await db.formDraft.count({ where: { workspaceId: staff.workspaceId } });
    const submissionsBefore = await db.formSubmission.count({ where: { workspaceId: staff.workspaceId } });

    const preview = await loadFormPreview(staff.ctx, form.id);
    expect(preview.status).toBe("DRAFT");
    expect(preview.form.draftToken).toBeNull();
    expect(await writes()).toEqual(before);
    expect(await db.formDraft.count({ where: { workspaceId: staff.workspaceId } })).toBe(draftsBefore);
    expect(await db.formSubmission.count({ where: { workspaceId: staff.workspaceId } })).toBe(submissionsBefore);
  });

  it("needs read permission on the resource behind each preview", async () => {
    const form = await db.form.findFirstOrThrow({ where: { workspaceId: staff.workspaceId } });
    const request = await db.clientRequest.findFirstOrThrow({ where: { workspaceId: staff.workspaceId } });
    const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { workspaceId: staff.workspaceId } });
    await expect(getRequest(nobody, request.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(getEnvelope(nobody, { envelopeId: envelope.id })).rejects.toBeInstanceOf(PermissionError);
    await expect(loadFormPreview(nobody, form.id)).rejects.toBeInstanceOf(PermissionError);
  });
});
