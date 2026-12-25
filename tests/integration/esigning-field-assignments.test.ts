import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { tokenFromLink } from "./helpers/token-from-link";
import { SIGNING_GRANTS } from "./helpers/signing-constants";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";

type Field = { envelopeDocumentId: string; recipientId: string; page: number; x: number; y: number; width: number; height: number; type: "SIGNATURE" | "DATE_SIGNED" };

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let ctx: Ctx;

interface Draft {
  envelopeId: string;
  docA: string;
  docB: string;
  mei: string;
  ravi: string;
}

// A draft with two made-up documents and two sequential signers, with no document assigned to anyone yet.
async function makeDraft(): Promise<Draft> {
  const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Board resolution pack", companyId: staff.company.id });
  const a = await addEnvelopeDocument(ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Resolution.pdf", bytes: await makePdfBytes(["Made-up resolution"]) } },
  });
  const b = await addEnvelopeDocument(ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Annex.pdf", bytes: await makePdfBytes(["Made-up annex"]) } },
  });
  const { recipients } = await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [
      { name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
      { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
    ],
  });
  const idOf = (name: string) => recipients.find((row) => row.name === name)!.id;
  return { envelopeId, docA: a.envelopeDocumentId, docB: b.envelopeDocumentId, mei: idOf("Mei Ling Tan"), ravi: idOf("Ravi Kumar") };
}

function field(recipientId: string, envelopeDocumentId: string, type: Field["type"] = "SIGNATURE"): Field {
  return { envelopeDocumentId, recipientId, page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.05, type };
}

async function rowsFor(envelopeId: string, recipientId: string): Promise<string[]> {
  const rows = await db.esigningRecipientDocument.findMany({ where: { envelopeId, recipientId }, select: { documentId: true } });
  return rows.map((row) => row.documentId).sort();
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("field-assign", SIGNING_GRANTS);
  ctx = staff.ctx;
  mocks.ctx = staff.ctx;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("signers and their fields", () => {
  it("a signer with no document assigned can be given a field, and gets exactly that row", async () => {
    const draft = await makeDraft();
    await setEnvelopeFields(ctx, { envelopeId: draft.envelopeId, fields: [field(draft.ravi, draft.docA)] });
    expect(await rowsFor(draft.envelopeId, draft.ravi)).toEqual([draft.docA].sort());
  });

  it("refuses a field for a CC recipient", async () => {
    const draft = await makeDraft();
    const { recipients } = await setEnvelopeRecipients(ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "SEQUENTIAL",
      recipients: [
        { id: draft.mei, name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
        { id: draft.ravi, name: "Ravi Kumar", email: "ravi.kumar@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
        { name: "Copy Person", email: "copy.person@kopi.example", role: "CC", type: "CC", documentIds: [] },
      ],
    });
    const cc = recipients.find((row) => row.name === "Copy Person")!;
    await expect(setEnvelopeFields(ctx, { envelopeId: draft.envelopeId, fields: [field(cc.id, draft.docA)] })).rejects.toThrow(
      new ValidationError("A field belongs to someone who does not sign this envelope."),
    );
  });

  it("refuses a field for a recipient of another envelope", async () => {
    const draft = await makeDraft();
    const other = await makeDraft();
    await expect(setEnvelopeFields(ctx, { envelopeId: draft.envelopeId, fields: [field(other.mei, draft.docA)] })).rejects.toThrow(
      "A field belongs to someone who does not sign this envelope.",
    );
  });

  it("saving the recipients again with no documents keeps a signer's fields and rows", async () => {
    const draft = await makeDraft();
    await setEnvelopeFields(ctx, { envelopeId: draft.envelopeId, fields: [field(draft.ravi, draft.docA)] });
    await setEnvelopeRecipients(ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "SEQUENTIAL",
      recipients: [
        { id: draft.mei, name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
        { id: draft.ravi, name: "Ravi Kumar", email: "ravi.kumar@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
      ],
    });
    expect(await db.esigningDocumentFieldDefinition.count({ where: { envelopeId: draft.envelopeId, recipientId: draft.ravi } })).toBe(1);
    expect(await rowsFor(draft.envelopeId, draft.ravi)).toEqual([draft.docA].sort());
  });

  it("removing a signer removes their fields only", async () => {
    const draft = await makeDraft();
    await setEnvelopeFields(ctx, {
      envelopeId: draft.envelopeId,
      fields: [field(draft.mei, draft.docA), field(draft.ravi, draft.docA)],
    });
    await setEnvelopeRecipients(ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "SEQUENTIAL",
      recipients: [{ id: draft.mei, name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [] }],
    });
    const left = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId: draft.envelopeId }, select: { recipientId: true } });
    expect(left.map((row) => row.recipientId)).toEqual([draft.mei]);
  });

  it("an old draft (everyone assigned to A and B) sends with each signer listed only where they have a field", async () => {
    const draft = await makeDraft();
    // The old assignments: both signers on both documents, but Mei's field is on A only and Ravi's on B only.
    for (const [recipientId, fieldDocument] of [[draft.mei, draft.docA], [draft.ravi, draft.docB]] as const) {
      await db.esigningRecipientDocument.createMany({
        data: [draft.docA, draft.docB].map((documentId) => ({ workspaceId: staff.workspaceId, envelopeId: draft.envelopeId, recipientId, documentId })),
        skipDuplicates: true,
      });
      await db.esigningDocumentFieldDefinition.create({
        data: {
          workspaceId: staff.workspaceId, envelopeId: draft.envelopeId, documentId: fieldDocument, recipientId,
          type: "SIGNATURE", pageNumber: 1, xPercent: 0.1, yPercent: 0.8, widthPercent: 0.3, heightPercent: 0.05, sortOrder: 0, label: "Signature",
        },
      });
    }
    await setEnvelopeDelivery(ctx, {
      envelopeId: draft.envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false,
      notifySignersOnCompletion: true, copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false,
    });
    const sent = await sendEnvelope(ctx, { envelopeId: draft.envelopeId });
    expect(await rowsFor(draft.envelopeId, draft.mei)).toEqual([draft.docA].sort());
    expect(await rowsFor(draft.envelopeId, draft.ravi)).toEqual([draft.docB].sort());
    const link = sent.links.find((row) => row.recipientId === draft.mei)!;
    const session = await loadSigningSession(publicSigningCtx(staff.workspaceId, "Signer", draft.mei), {
      recipientId: draft.mei,
      accessVerified: true,
      now: new Date(),
    });
    expect(session.documents.map((document) => document.id)).toEqual([draft.docA]);
    expect(link.url).toBeTruthy();
  });

  it("a document with only a date field is still refused at sending", async () => {
    const draft = await makeDraft();
    await setEnvelopeFields(ctx, {
      envelopeId: draft.envelopeId,
      fields: [field(draft.mei, draft.docA), field(draft.ravi, draft.docA), field(draft.mei, draft.docB, "DATE_SIGNED")],
    });
    await setEnvelopeDelivery(ctx, {
      envelopeId: draft.envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false,
      notifySignersOnCompletion: true, copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false,
    });
    await expect(sendEnvelope(ctx, { envelopeId: draft.envelopeId })).rejects.toThrow();
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: draft.envelopeId } });
    expect(envelope.status).toBe("DRAFT");
  });

  it("each signer needs a signature somewhere", async () => {
    const draft = await makeDraft();
    await setEnvelopeFields(ctx, {
      envelopeId: draft.envelopeId,
      fields: [field(draft.mei, draft.docA), field(draft.ravi, draft.docA, "DATE_SIGNED")],
    });
    await setEnvelopeDelivery(ctx, {
      envelopeId: draft.envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false,
      notifySignersOnCompletion: true, copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false,
    });
    await expect(sendEnvelope(ctx, { envelopeId: draft.envelopeId })).rejects.toThrow();
  });

  it("auto-place with no assignments places a signature for every signer on every document", async () => {
    const draft = await makeDraft();
    await autoPlaceSignatureFields(ctx, { envelopeId: draft.envelopeId });
    for (const documentId of [draft.docA, draft.docB]) {
      for (const recipientId of [draft.mei, draft.ravi]) {
        const signatures = await db.esigningDocumentFieldDefinition.count({
          where: { envelopeId: draft.envelopeId, documentId, recipientId, type: "SIGNATURE" },
        });
        expect(signatures).toBe(1);
      }
    }
    expect(await rowsFor(draft.envelopeId, draft.ravi)).toEqual([draft.docA, draft.docB].sort());
  });

  // In the wizard every signer stays on every document: what a signer happens to have a field on never narrows auto-place.
  it("auto-place adds every signer to every document, also one who had a field on one document only", async () => {
    const draft = await makeDraft();
    await setEnvelopeFields(ctx, { envelopeId: draft.envelopeId, fields: [field(draft.mei, draft.docA)] });
    expect(await rowsFor(draft.envelopeId, draft.mei)).toEqual([draft.docA]);
    await autoPlaceSignatureFields(ctx, { envelopeId: draft.envelopeId });
    for (const recipientId of [draft.mei, draft.ravi]) {
      expect(await rowsFor(draft.envelopeId, recipientId)).toEqual([draft.docA, draft.docB].sort());
    }
  });

  it("a signer with only a date field on one document can sign it, and the envelope completes", async () => {
    const draft = await makeDraft();
    // Signing in any order, so both links exist at once.
    await setEnvelopeRecipients(ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "PARALLEL",
      recipients: [
        { id: draft.mei, name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
        { id: draft.ravi, name: "Ravi Kumar", email: "ravi.kumar@kopi.example", role: "Director", type: "SIGNER", documentIds: [] },
      ],
    });
    await setEnvelopeFields(ctx, {
      envelopeId: draft.envelopeId,
      fields: [field(draft.mei, draft.docA), field(draft.mei, draft.docB, "DATE_SIGNED"), field(draft.ravi, draft.docB)],
    });
    await setEnvelopeDelivery(ctx, {
      envelopeId: draft.envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false,
      notifySignersOnCompletion: true, copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false,
    });
    const sent = await sendEnvelope(ctx, { envelopeId: draft.envelopeId });
    let outcome = { completed: false };
    for (const [recipientId, name] of [[draft.mei, "Mei Ling Tan"], [draft.ravi, "Ravi Kumar"]] as const) {
      const link = (await resolveSigningToken(tokenFromLink(sent.links.find((row) => row.recipientId === recipientId)!.url)))!;
      const signer = publicSigningCtx(link.workspaceId, name, link.recipientId);
      const at = { ip: "192.0.2.1", userAgent: "test", now: new Date() };
      await recordConsent(signer, { recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId), envelopeId: link.envelopeId, ...at });
      outcome = await submitSignature(signer, {
        envelopeId: link.envelopeId, recipientId: link.recipientId, signatureDataUrl: PNG_DATA_URL, inputs: await appliedBoxes(link.recipientId), accessVerified: false, ...at,
      });
    }
    expect(outcome.completed).toBe(true);
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: draft.envelopeId } });
    expect(envelope.status).toBe("COMPLETED");
  });
});
