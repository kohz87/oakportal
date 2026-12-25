import "./load-test-env";
import { deflateSync, crc32 } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { POST as savePost } from "@/app/(public)/s/[token]/save/route";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { loadOtherSignatures } from "@/server/esigning/public/load-other-signatures";
import { loadCompletionBundle } from "@/server/esigning/public/load-completion-bundle";
import { loadDraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { createSaveQueue } from "@/app/(public)/s/[token]/_lib/create-save-queue";
import { sendDraft } from "@/app/(public)/s/[token]/_lib/send-draft";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { readStoredFile } from "@/lib/storage/read-file";
import { storeFile } from "@/lib/storage/store-file";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { sweepDraftFiles } from "@/server/esigning/public/sweep-draft-files";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { fixRecipientEmail } from "@/server/esigning/fix-recipient-email";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { countModelRows } from "@/server/backups/count-model-rows";
import { buildBackupInMemory } from "../helpers/old-backup/build-backup-in-memory";
import { esigningExpiryJob } from "@/lib/jobs/jobs/esigning-expiry";
import { getScopedDb } from "@/lib/db/scoped";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { POST as declinePost } from "@/app/(public)/s/[token]/decline/route";
import { DRAFT_FILE_PREFIX } from "@/server/esigning/public/draft-value-where";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { postSigningForm } from "./helpers/post-signing-form";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

// A small RGBA PNG (the colour type the signing page sends), solid grey, built in memory. Its shade changes the bytes.
function pngDataUrl(width: number, height: number, shade = 180): string {
  const chunk = (type: string, data: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    out.set(Buffer.from(type, "ascii"), 4);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  const header = new Uint8Array(13);
  const headerView = new DataView(header.buffer);
  headerView.setUint32(0, width);
  headerView.setUint32(4, height);
  header.set([8, 6, 0, 0, 0], 8);
  const row = new Uint8Array(1 + width * 4).fill(shade);
  row[0] = 0;
  const raw = new Uint8Array(row.length * height);
  for (let y = 0; y < height; y++) raw.set(row, y * row.length);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", new Uint8Array(deflateSync(raw))),
    chunk("IEND", new Uint8Array(0)),
  ];
  const png = Buffer.concat(parts.map((part) => Buffer.from(part)));
  return "data:image/png;base64," + png.toString("base64");
}

// Saved progress: drafts are saved while the signer works, are never a signature, and are cleared when the envelope moves on.
// The drafts of one signer are visible to nobody else. The mail is mocked and no link is printed.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return { ...original, sendMail: vi.fn(async () => undefined) };
});

const workspaces: string[] = [];
const IP = "203.0.113.7";
const SECOND = "Wei Ming Lim";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  delete process.env.APP_PUBLIC_URL;
});

// Sets up an envelope with one text field for each signer, and consent given by the signers named.
async function setUp(label: string, options: { secondSigner?: boolean; requiresAccessCode?: boolean; consent?: boolean } = {}) {
  const t = await sentSigningEnvelope(label, { requiresAccessCode: options.requiresAccessCode ?? false, secondSigner: options.secondSigner ?? true });
  workspaces.push(t.staff.workspaceId);
  const second = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: SECOND } });
  const fieldA = await addText(t.staff.workspaceId, t.envelopeId, t.documentId, t.recipientId, "Full name");
  const fieldB = await addText(t.staff.workspaceId, t.envelopeId, t.documentId, second.id, "Full name");
  if (options.consent !== false) {
    for (const recipientId of [t.recipientId, second.id]) {
      await recordConsent(publicSigningCtx(t.staff.workspaceId, "Signer", recipientId), {
        recipientId, sessionVersion: await sessionVersionOf(recipientId),
        envelopeId: t.envelopeId,
        accessVerified: false,
        ip: IP,
        userAgent: "vitest",
        now: new Date(),
      });
    }
  }
  return { t, second, fieldA, fieldB, ctxA: publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId) };
}

async function addText(workspaceId: string, envelopeId: string, documentId: string, recipientId: string, label: string): Promise<string> {
  const field = await db.esigningDocumentFieldDefinition.create({
    data: {
      workspaceId,
      envelopeId,
      documentId,
      recipientId,
      type: "TEXT",
      pageNumber: 1,
      xPercent: 0.1,
      yPercent: 0.1,
      widthPercent: 0.3,
      heightPercent: 0.05,
      required: false,
      label,
      sortOrder: 90,
    },
  });
  return field.id;
}

// Posts a draft save on a link, the way the page does.
function save(token: string, fields: Record<string, string>) {
  return postSigningForm(savePost, token, "/save", fields);
}

describe("saved progress on the signing page", () => {
  it("keeps the answers after a reload, and writes one audit entry for the first save", async () => {
    const { t, fieldA, ctxA } = await setUp("draft-reload");
    const first = await save(t.token, { revision: "1", ["field-" + fieldA]: "Made-up draft", signature: pngDataUrl(40, 20) });
    expect(first.status).toBe(200);
    expect(await save(t.token, { revision: "2", ["field-" + fieldA]: "Made-up draft two" })).toHaveProperty("status", 200);
    const draft = await loadDraftAnswers(ctxA, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(draft.revision).toBe(2);
    expect(draft.fields[fieldA]).toBe("Made-up draft two");
    expect(draft.signature.startsWith("data:image/png;base64,")).toBe(true);
    const audits = await db.auditLog.count({ where: { workspaceId: t.staff.workspaceId, action: "ESIGNING_PROGRESS_SAVED", resourceId: t.envelopeId } });
    expect(audits).toBe(1);
  });

  it("refuses a save for a signer who has not consented, and for a closed envelope", async () => {
    const { t } = await setUp("draft-refuse", { consent: false });
    expect((await save(t.token, { revision: "1" })).status).toBe(409);
    const closed = await setUp("draft-voided");
    await voidEnvelope(closed.t.staff.ctx, { envelopeId: closed.t.envelopeId, reason: "Wrong client" });
    // Voiding clears the link tokens, so the old link no longer resolves and the save is refused as not found.
    expect((await save(closed.t.token, { revision: "1" })).status).toBe(404);
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: closed.t.recipientId } })).toBe(0);
  });

  it("ignores a field id of the other signer", async () => {
    const { t, fieldB } = await setUp("draft-other-field");
    await save(t.token, { revision: "1", ["field-" + fieldB]: "Not yours" });
    expect(await db.esigningDocumentFieldValue.count({ where: { fieldDefinitionId: fieldB } })).toBe(0);
  });

  it("refuses a stale save, and keeps the newer answers", async () => {
    const { t, fieldA, ctxA } = await setUp("draft-stale");
    await save(t.token, { revision: "2", ["field-" + fieldA]: "Newer" });
    const late = await save(t.token, { revision: "1", ["field-" + fieldA]: "Older" });
    expect(late.status).toBe(409);
    expect(await late.json()).toEqual({ reason: "stale", revision: 2 });
    const draft = await loadDraftAnswers(ctxA, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(draft.fields[fieldA]).toBe("Newer");
  });

  it("refuses an oversized body, a server action call, and a picture that is not a PNG", async () => {
    const { t } = await setUp("draft-limits");
    const big = new Request(SIGNING_ORIGIN + "/s/" + t.token + "/save", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(3 * 1024 * 1024) },
      body: "revision=1",
    });
    expect((await savePost(big, { params: Promise.resolve({ token: t.token }) })).status).toBe(413);
    const action = await postSigningForm(savePost, t.token, "/save", { revision: "1" }, { "next-action": "x" });
    expect(action.status).toBe(403);
    const notPng = await save(t.token, { revision: "1", signature: "data:image/png;base64," + Buffer.from("not a png").toString("base64") });
    expect(notPng.status).toBe(400);
  });

  it("replaces a picture: the old file goes; the same picture stores nothing new; a removed one is deleted", async () => {
    const { t, ctxA } = await setUp("draft-files");
    await save(t.token, { revision: "1", signature: pngDataUrl(40, 20) });
    const firstFiles = await db.storedFile.findMany({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } });
    expect(firstFiles).toHaveLength(1);
    await save(t.token, { revision: "2", signature: pngDataUrl(40, 20) });
    expect(await db.storedFile.count({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } })).toBe(1);
    await save(t.token, { revision: "3", signature: pngDataUrl(50, 25) });
    const replaced = await db.storedFile.findMany({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } });
    expect(replaced.map((f) => f.id)).not.toContain(firstFiles[0]!.id);
    await save(t.token, { revision: "4", signature: "" });
    expect(await db.storedFile.count({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } })).toBe(0);
    const draft = await loadDraftAnswers(ctxA, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(draft.signature).toBe("");
  });

  it("keeps one signer's draft from the other signer, staff and the signed record", async () => {
    const { t, second, fieldB, ctxA } = await setUp("draft-private");
    const ctxB = publicSigningCtx(t.staff.workspaceId, SECOND, second.id);
    await db.esigningDocumentFieldValue.create({
      data: { workspaceId: t.staff.workspaceId, fieldDefinitionId: fieldB, recipientId: second.id, value: "Draft of B", revision: 1, filledAt: new Date() },
    });
    const sessionA = await loadSigningSession(ctxA, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(JSON.stringify(sessionA)).not.toContain("Draft of B");
    await db.esigningDocumentFieldValue.deleteMany({ where: { recipientId: second.id } });
    await save(t.otherToken!, { revision: "1", ["field-" + fieldB]: "Draft of B", signature: pngDataUrl(40, 20) });
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: second.id, signatureFileId: { not: null } } })).toBeGreaterThan(0);
    expect(await loadOtherSignatures(ctxA, { recipientId: t.recipientId, accessVerified: true, now: new Date() })).toEqual([]);
    const sessionB = await loadSigningSession(ctxB, { recipientId: second.id, accessVerified: true, now: new Date() });
    expect(JSON.stringify(sessionB)).not.toContain("Draft of B");
    const ownDraft = await loadDraftAnswers(ctxB, { recipientId: second.id, accessVerified: true, now: new Date() });
    expect(ownDraft.fields[fieldB]).toBe("Draft of B");
    const bundle = await loadCompletionBundle(t.staff.ctx, t.envelopeId);
    expect(JSON.stringify(bundle.values)).not.toContain("Draft of B");
  });

  it("signing stores exactly what was posted, and the draft files are gone", async () => {
    const { t, fieldA, ctxA } = await setUp("draft-sign");
    await save(t.token, { revision: "1", ["field-" + fieldA]: "Draft text", signature: pngDataUrl(40, 20) });
    const draftFiles = await db.storedFile.findMany({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } });
    expect(draftFiles).toHaveLength(1);
    await submitSignature(ctxA, {
      envelopeId: t.envelopeId,
      recipientId: t.recipientId,
      signatureDataUrl: pngDataUrl(50, 25),
      inputs: { ...(await appliedBoxes(t.recipientId)), [fieldA]: "Final text" },
      accessVerified: true,
      ip: IP,
      userAgent: "vitest",
      now: new Date(),
    });
    const row = await db.esigningDocumentFieldValue.findFirstOrThrow({ where: { fieldDefinitionId: fieldA, recipientId: t.recipientId } });
    expect(row.value).toBe("Final text");
    expect(row.signedAt).not.toBeNull();
    expect(await db.storedFile.count({ where: { id: { in: draftFiles.map((f) => f.id) } } })).toBe(0);
  });

  it("clears the drafts of every signer when the envelope is declined or voided", async () => {
    const declined = await setUp("draft-declined");
    await save(declined.t.token, { revision: "1", ["field-" + declined.fieldA]: "Draft" });
    const ctxB = publicSigningCtx(declined.t.staff.workspaceId, SECOND, declined.second.id);
    await declineToSign(ctxB, {
      envelopeId: declined.t.envelopeId,
      recipientId: declined.second.id, sessionVersion: await sessionVersionOf(declined.second.id),
      reason: "Made-up reason",
      accessVerified: true,
      ip: IP,
      userAgent: "vitest",
      now: new Date(),
    });
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: { in: [declined.t.recipientId, declined.second.id] } } })).toBe(0);

    const voided = await setUp("draft-void");
    await save(voided.t.token, { revision: "1", ["field-" + voided.fieldA]: "Draft" });
    await voidEnvelope(voided.t.staff.ctx, { envelopeId: voided.t.envelopeId, reason: "Wrong client" });
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: voided.t.recipientId } })).toBe(0);
  });

  it("sweeps an old orphan draft file only, never a recent one", async () => {
    const { t } = await setUp("draft-sweep");
    const old = await db.storedFile.create({
      data: { workspaceId: t.staff.workspaceId, storageKey: "made-up/old-draft.png", name: DRAFT_FILE_PREFIX + "signature.png", mimeType: "image/png", sizeBytes: 1, sha256: "0", provider: "local", createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) },
    });
    const recent = await db.storedFile.create({
      data: { workspaceId: t.staff.workspaceId, storageKey: "made-up/recent-draft.png", name: DRAFT_FILE_PREFIX + "signature.png", mimeType: "image/png", sizeBytes: 1, sha256: "0", provider: "local" },
    });
    const swept = await sweepDraftFiles(t.staff.ctx, new Date());
    expect(swept).toBe(1);
    expect(await db.storedFile.findUnique({ where: { id: old.id } })).toBeNull();
    expect(await db.storedFile.findUnique({ where: { id: recent.id } })).not.toBeNull();
  });

  it("is in no staff view, no copy and no backup, and editing signers after sending is refused", async () => {
    const { t, second, fieldB } = await setUp("draft-readers");
    await save(t.otherToken!, { revision: "1", ["field-" + fieldB]: "Secret draft text", signature: pngDataUrl(40, 20) });
    const draftFile = await db.storedFile.findFirstOrThrow({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } });

    const view = await getEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    expect(JSON.stringify(view)).not.toContain("Secret draft text");
    expect(JSON.stringify(view)).not.toContain(draftFile.id);
    const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId } });
    expect(JSON.stringify(events)).not.toContain("Secret draft text");

    // Only an ended envelope can be copied. It is ended by hand here, so the draft is still in the tables when it is copied.
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "EXPIRED" } });
    const copy = await copyEnvelopeAsDraft(t.staff.ctx, { envelopeId: t.envelopeId });
    expect(await db.esigningDocumentFieldValue.count({ where: { recipient: { envelopeId: copy.envelopeId } } })).toBe(0);

    const payload = await buildBackupInMemory(t.staff.ctx);
    expect(payload.manifest.models.EsigningDocumentFieldValue).toBe(0);
    expect(await countModelRows(getScopedDb(t.staff.ctx), "EsigningDocumentFieldValue")).toBe(0);
    expect(payload.manifest.files.map((file) => file.id)).not.toContain(draftFile.id);
    expect(payload.manifest.models.StoredFile).toBe(await countModelRows(getScopedDb(t.staff.ctx), "StoredFile"));
    for (const entry of payload.dataEntries) expect(Buffer.from(entry.bytes).toString("utf8")).not.toContain(draftFile.id);

    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "SENT" } });
    await expect(
      setEnvelopeRecipients(t.staff.ctx, {
        envelopeId: t.envelopeId,
        signingOrder: "PARALLEL",
        recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [t.documentId] }],
      }),
    ).rejects.toThrow();
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: second.id, value: "Secret draft text" } })).toBe(1);
  });

  it("keeps a signed value with no signed time, as imported envelopes have, in completion and backups", async () => {
    const { t, fieldA } = await setUp("draft-imported");
    await db.esigningDocumentFieldValue.create({
      data: { workspaceId: t.staff.workspaceId, fieldDefinitionId: fieldA, recipientId: t.recipientId, value: "Imported answer", filledAt: new Date() },
    });
    await db.esigningEnvelopeRecipient.update({ where: { id: t.recipientId }, data: { status: "SIGNED" } });
    const bundle = await loadCompletionBundle(t.staff.ctx, t.envelopeId);
    expect(JSON.stringify(bundle.values)).toContain("Imported answer");
    expect(await countModelRows(getScopedDb(t.staff.ctx), "EsigningDocumentFieldValue")).toBe(1);
  });

  it("refuses a save after signing and after expiry", async () => {
    const signed = await setUp("draft-after-sign");
    await submitSignature(signed.ctxA, {
      envelopeId: signed.t.envelopeId,
      recipientId: signed.t.recipientId,
      signatureDataUrl: pngDataUrl(40, 20),
      inputs: await appliedBoxes(signed.t.recipientId),
      accessVerified: true,
      ip: IP,
      userAgent: "vitest",
      now: new Date(),
    });
    expect((await save(signed.t.token, { revision: "9", ["field-" + signed.fieldA]: "Too late" })).status).toBe(409);
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: signed.t.recipientId, value: "Too late" } })).toBe(0);

    const expired = await setUp("draft-after-expiry");
    await db.esigningEnvelope.update({ where: { id: expired.t.envelopeId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await save(expired.t.token, { revision: "1" })).status).toBe(409);
  });

  it("clears drafts and their files when the envelope expires or a signer's email is corrected", async () => {
    const lapsed = await setUp("draft-expiry-job");
    await save(lapsed.t.token, { revision: "1", ["field-" + lapsed.fieldA]: "Draft", signature: pngDataUrl(40, 20) });
    await db.esigningEnvelope.update({ where: { id: lapsed.t.envelopeId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await esigningExpiryJob({ log: { warn: () => {}, info: () => {}, error: () => {} } } as unknown as Parameters<typeof esigningExpiryJob>[0]);
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: lapsed.t.recipientId } })).toBe(0);
    expect(await db.storedFile.count({ where: { workspaceId: lapsed.t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } })).toBe(0);

    const fixed = await setUp("draft-fix-email");
    await save(fixed.t.token, { revision: "1", ["field-" + fixed.fieldA]: "Draft", signature: pngDataUrl(40, 20) });
    await fixRecipientEmail(fixed.t.staff.ctx, { envelopeId: fixed.t.envelopeId, recipientId: fixed.t.recipientId, email: "mei.tan@kopi.example" });
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: fixed.t.recipientId } })).toBe(0);
    expect(await db.storedFile.count({ where: { workspaceId: fixed.t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } })).toBe(0);
  }, 120_000);

  it("counts saves apart from the consent, sign and decline allowance", async () => {
    const { t } = await setUp("draft-rate");
    await db.authAttempt.createMany({ data: Array.from({ length: 600 }, () => ({ key: "esign:save:" + hashAccessToken(t.token) })) });
    expect((await save(t.token, { revision: "1" })).status).toBe(429);
    const declined = await postSigningForm(declinePost, t.token, "/decline", { reason: "Made-up reason" });
    expect(declined.status).toBe(303);
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: t.envelopeId } })).status).toBe("DECLINED");
    expect(await db.authAttempt.count({ where: { key: "esign:post:" + hashAccessToken(t.token) } })).toBe(1);
  });

  it("leaves alone a picture file this feature did not store, as an imported row may point at one", async () => {
    const { t, fieldA } = await setUp("draft-foreign-file");
    const file = await db.storedFile.create({
      data: { workspaceId: t.staff.workspaceId, storageKey: "made-up/imported.png", name: "imported-signature.png", mimeType: "image/png", sizeBytes: 1, sha256: "0", provider: "local" },
    });
    await db.esigningDocumentFieldValue.create({
      data: { workspaceId: t.staff.workspaceId, fieldDefinitionId: fieldA, recipientId: t.recipientId, signatureFileId: file.id },
    });
    await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId, reason: "Wrong client" });
    expect(await db.storedFile.findUnique({ where: { id: file.id } })).not.toBeNull();
  });

  it("refuses a save from a code signer without the code, and from a signer whose turn it is not", async () => {
    const coded = await setUp("draft-no-code", { requiresAccessCode: true, consent: false });
    expect((await save(coded.t.token, { revision: "1", ["field-" + coded.fieldA]: "Draft" })).status).toBe(401);
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: coded.t.recipientId } })).toBe(0);

    const queued = await setUp("draft-not-my-turn");
    await db.esigningEnvelope.update({ where: { id: queued.t.envelopeId }, data: { signingOrder: "SEQUENTIAL" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: queued.t.recipientId }, data: { signingOrder: 1 } });
    await db.esigningEnvelopeRecipient.update({ where: { id: queued.second.id }, data: { signingOrder: 2 } });
    expect((await save(queued.t.otherToken!, { revision: "1", ["field-" + queued.fieldB]: "Early" })).status).toBe(409);
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: queued.second.id } })).toBe(0);
  });

  it("keeps newer work from another device when an old tab changes one answer", async () => {
    const { t, fieldA, ctxA } = await setUp("draft-old-tab");
    const other = await addText(t.staff.workspaceId, t.envelopeId, t.documentId, t.recipientId, "Role");
    const empty = { fields: { [fieldA]: "", [other]: "" }, signature: "", initials: "" };
    // The tab posts through the real route, as the browser would.
    vi.stubGlobal("fetch", (_url: string, init: { body: URLSearchParams }) => save(t.token, Object.fromEntries(init.body)));
    try {
      // The phone saves answers and a signature after the laptop tab was opened.
      await save(t.token, { revision: "1", ["field-" + fieldA]: "Phone name", ["field-" + other]: "Phone role", signature: pngDataUrl(40, 20) });
      const read = () => loadDraftAnswers(ctxA, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
      const phone = await read();

      // A tab that is behind is refused and sends nothing more.
      const behind = createSaveQueue({ revision: 0, saved: empty, delayMs: 0, send: (body) => sendDraft(t.token, body), onState: () => undefined });
      behind.change({ ...empty, fields: { ...empty.fields, [other]: "Laptop role" } }, true);
      expect(await behind.flush()).toBe("reload");
      expect(await read()).toEqual(phone);

      // A tab whose count ran ahead (failed sends) is accepted, and still changes only what was typed in it.
      const ahead = createSaveQueue({ revision: 8, saved: empty, delayMs: 0, send: (body) => sendDraft(t.token, body), onState: () => undefined });
      ahead.change({ ...empty, fields: { ...empty.fields, [other]: "Laptop role" } }, true);
      expect(await ahead.flush()).toBe("saved");
      const after = await read();
      expect(after.fields[other]).toBe("Laptop role");
      expect(after.fields[fieldA]).toBe("Phone name");
      expect(after.signature).toBe(phone.signature);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // Signing writes every field over its draft, so only the row's other columns show whether the draft rows were replaced.
  it("stores a signed answer as a new row that keeps nothing of the draft", async () => {
    const { t, fieldA, ctxA } = await setUp("draft-cleared");
    await save(t.token, { revision: "5", ["field-" + fieldA]: "Abandoned words" });
    await submitSignature(ctxA, {
      envelopeId: t.envelopeId,
      recipientId: t.recipientId,
      signatureDataUrl: pngDataUrl(40, 20),
      inputs: await appliedBoxes(t.recipientId),
      accessVerified: true,
      ip: IP,
      userAgent: "vitest",
      now: new Date(),
    });
    const rows = await db.esigningDocumentFieldValue.findMany({ where: { recipientId: t.recipientId } });
    expect(rows.length).toBeGreaterThan(0);
    // A new row starts at revision 1; an overwritten draft would still carry 5.
    expect(rows.map((row) => row.revision)).toEqual(rows.map(() => 1));
    expect(JSON.stringify(rows)).not.toContain("Abandoned words");
  });

  it("never removes a person's own file because of its name", async () => {
    const { t, fieldA } = await setUp("draft-own-files");
    const png = Buffer.from(pngDataUrl(40, 20).split(",")[1]!, "base64");
    const pdf = await makePdfBytes(["Made-up agreement"]);
    // A vault document and an envelope's source file with the prefix, and a vault file with exactly a draft picture's name.
    // A file with the prefix that nothing refers to: only its name sets it apart from a draft picture.
    await storeFile(t.staff.ctx, { name: "esign-draft-notes.pdf", mimeType: "application/pdf", bytes: pdf });
    // A second person of the same workspace who may file vault documents.
    const role = await makeRole(t.staff.workspaceId, [["vault", "CREATE"]]);
    const filer = await makeUser({ name: "Wei Ming Lim" });
    await makeMembership(filer.id, t.staff.workspaceId, role.id);
    const filerCtx = personCtx(filer.id, t.staff.workspaceId, role.id);
    for (const [name, bytes] of [["esign-draft-agreement.pdf", pdf], ["esign-draft-signature.png", png]] as const) {
      await uploadVaultDocument(filerCtx, { companyId: t.staff.company.id, file: { name, type: "", bytes }, source: "STAFF" });
    }
    const draftEnvelope = await createEnvelopeDraft(t.staff.ctx, { title: "Made-up lease", companyId: t.staff.company.id });
    await addEnvelopeDocument(t.staff.ctx, {
      envelopeId: draftEnvelope.envelopeId,
      source: { kind: "UPLOAD", file: { name: "esign-draft-lease.pdf", bytes: pdf } },
      visibility: "EVERYONE",
    });
    // An imported draft row that points at a vault file: the row is left out of a backup, the file is not.
    const shared = await db.storedFile.findFirstOrThrow({ where: { workspaceId: t.staff.workspaceId, name: "esign-draft-signature.png" } });
    await db.esigningDocumentFieldValue.create({
      data: { workspaceId: t.staff.workspaceId, fieldDefinitionId: fieldA, recipientId: t.recipientId, signatureFileId: shared.id },
    });
    const own = await db.storedFile.findMany({ where: { workspaceId: t.staff.workspaceId, name: { startsWith: DRAFT_FILE_PREFIX } } });
    expect(own.map((file) => file.name).sort()).toEqual(["esign-draft-agreement.pdf", "esign-draft-lease.pdf", "esign-draft-notes.pdf", "esign-draft-signature.png"]);
    await db.storedFile.updateMany({ where: { id: { in: own.map((file) => file.id) } }, data: { createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) } });

    expect(await sweepDraftFiles(t.staff.ctx, new Date())).toBe(0);
    await esigningExpiryJob({ log: { warn: () => {}, info: () => {}, error: () => {} } } as unknown as Parameters<typeof esigningExpiryJob>[0]);
    await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId, reason: "Wrong client" });
    for (const file of own) expect((await readStoredFile(t.staff.ctx, file.id)).bytes.byteLength, file.name).toBeGreaterThan(0);
    const payload = await buildBackupInMemory(t.staff.ctx);
    expect(payload.manifest.files.map((file) => file.id)).toEqual(expect.arrayContaining(own.map((file) => file.id)));
    // The expiry job walks every workspace in the test database, so this one gets longer.
  }, 120_000);

  it("writes the first-save entry for a signer who already has rows from the old system", async () => {
    const { t, fieldA } = await setUp("draft-audit-imported");
    await db.esigningDocumentFieldValue.create({
      data: { workspaceId: t.staff.workspaceId, fieldDefinitionId: fieldA, recipientId: t.recipientId, value: "Imported", revision: 1 },
    });
    await save(t.token, { revision: "2", ["field-" + fieldA]: "Mine" });
    await save(t.token, { revision: "3", ["field-" + fieldA]: "Mine again" });
    expect(await db.auditLog.count({ where: { workspaceId: t.staff.workspaceId, action: "ESIGNING_PROGRESS_SAVED" } })).toBe(1);
  });
});
