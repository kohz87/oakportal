import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as otherSignatureGet } from "@/app/(public)/s/[token]/signatures/[fieldId]/route";
import { POST as declinePost } from "@/app/(public)/s/[token]/decline/route";
import { POST as signPost } from "@/app/(public)/s/[token]/sign/route";
import { accessCookieName } from "@/app/(public)/s/[token]/_lib/access-cookie-name";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { loadOtherSignatures } from "@/server/esigning/public/load-other-signatures";
import { loadOtherSignatureFile } from "@/server/esigning/public/load-other-signature-file";
import { loadSignerSenderName } from "@/server/esigning/public/load-signer-sender-name";
import { makeAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { keepFieldsOff } from "./helpers/keep-fields-off";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";
import { tokenFromLink } from "./helpers/token-from-link";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

// Other signers' pictures on a signing page: only after the code and consent, only on documents this signer may see, and only as
// a PNG from the picture route. Made-up people and addresses only. No failure message carries a link or a token.

const mail = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return { ...real, sendMail: (...args: unknown[]) => mail.send(...args) };
});

const WIDTH = 600;
const HEIGHT = 180;
const ip = "203.0.113.9";
const userAgent = "vitest";
const workspaces: string[] = [];
const authKeys: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
  mail.send.mockResolvedValue({ id: "outbox-1", mode: "outbox" });
});

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: authKeys } } });
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  delete process.env.APP_PUBLIC_URL;
});

// A stroke across a blank canvas, enough ink to pass the blank check.
function strokeCanvas(row: number): Uint8Array {
  const rgba = new Uint8Array(WIDTH * HEIGHT * 4);
  for (let y = row; y < row + 6; y++) {
    for (let x = 40; x < 560; x++) {
      const i = (y * WIDTH + x) * 4;
      rgba[i] = 20;
      rgba[i + 1] = 40;
      rgba[i + 2] = 160;
      rgba[i + 3] = 255;
    }
  }
  return rgba;
}

const pngUrl = (rgba: Uint8Array) => "data:image/png;base64," + Buffer.from(encodeRgbaPng(WIDTH, HEIGHT, rgba)).toString("base64");

// A signer consents, then signs their signature box (the way the page does, through the same services).
async function consentAndSign(ws: string, envelopeId: string, recipientId: string, accessVerified: boolean) {
  await recordConsent(publicSigningCtx(ws, "Signer", recipientId), { recipientId, sessionVersion: await sessionVersionOf(recipientId), envelopeId, accessVerified, ip, userAgent, now: new Date() });
  await submitSignature(publicSigningCtx(ws, "Signer", recipientId), {
    envelopeId,
    recipientId,
    signatureDataUrl: pngUrl(strokeCanvas(40)),
    initialsDataUrl: null,
    inputs: await appliedBoxes(recipientId),
    accessVerified,
    ip,
    userAgent,
    now: new Date(),
  });
}

// The route, called the way Next calls it.
function getPicture(token: string, fieldId: string, cookie?: string): Promise<Response> {
  const headers: Record<string, string> = cookie ? { cookie } : {};
  const request = new Request(SIGNING_ORIGIN + "/s/" + encodeURIComponent(token) + "/signatures/" + fieldId, { headers });
  return otherSignatureGet(request, { params: Promise.resolve({ token, fieldId }) });
}

// The signature box of one recipient.
async function signatureFieldOf(recipientId: string) {
  return db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { recipientId, type: "SIGNATURE" } });
}

// A form post to the sign route, the way the signing page sends it, with an optional cookie.
function postDecline(token: string) {
  const body = new URLSearchParams({ reason: "The price is wrong" }).toString();
  const request = new Request(SIGNING_ORIGIN + "/s/" + token + "/decline", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Content-Length": String(body.length) },
    body,
  });
  return declinePost(request, { params: Promise.resolve({ token }) });
}

function postSign(token: string, cookie?: string) {
  const body = new URLSearchParams({ signature: pngUrl(strokeCanvas(40)) }).toString();
  const headers: Record<string, string> = {
    "content-type": "application/x-www-form-urlencoded",
    "content-length": String(new TextEncoder().encode(body).byteLength),
  };
  if (cookie) headers.cookie = cookie;
  const request = new Request(SIGNING_ORIGIN + "/s/" + encodeURIComponent(token) + "/sign", { method: "POST", headers, body });
  return signPost(request, { params: Promise.resolve({ token }) });
}

describe("other signers' signatures on the signing page", () => {
  it("lists nothing before anyone has signed", async () => {
    const t = await sentSigningEnvelope("other-sigs-empty", { requiresAccessCode: false, secondSigner: true });
    workspaces.push(t.staff.workspaceId);
    await recordConsent(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId),
      envelopeId: t.envelopeId,
      accessVerified: false,
      ip,
      userAgent,
      now: new Date(),
    });
    const rows = await loadOtherSignatures(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId,
      accessVerified: true,
      now: new Date(),
    });
    expect(rows).toEqual([]);
  });

  it("shows Ravi's box to Mei after consent, with his name, and serves its picture as a PNG", async () => {
    const t = await sentSigningEnvelope("other-sigs-shown", { requiresAccessCode: false, secondSigner: true });
    workspaces.push(t.staff.workspaceId);
    const ravi = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: "Wei Ming Lim" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: ravi.id }, data: { name: "Ravi Kumar" } });
    await consentAndSign(t.staff.workspaceId, t.envelopeId, ravi.id, false);
    await recordConsent(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId),
      envelopeId: t.envelopeId,
      accessVerified: false,
      ip,
      userAgent,
      now: new Date(),
    });

    const ctx = publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId);
    const rows = await loadOtherSignatures(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    // One picture; the date Ravi signed on stands there as words.
    expect(rows.filter((row) => row.kind !== "text").map((row) => row.signerName)).toEqual(["Ravi Kumar"]);

    const field = await signatureFieldOf(ravi.id);
    const res = await getPicture(t.token, field.id);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it("answers 404 for an unknown link, an unknown box, Mei's own box, and Mei before consent", async () => {
    const t = await sentSigningEnvelope("other-sigs-refuse", { requiresAccessCode: false, secondSigner: true });
    workspaces.push(t.staff.workspaceId);
    const ravi = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: "Wei Ming Lim" } });
    await consentAndSign(t.staff.workspaceId, t.envelopeId, ravi.id, false);

    const before = await getPicture(t.token, (await signatureFieldOf(ravi.id)).id);
    expect(before.status).toBe(404);

    await recordConsent(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId),
      envelopeId: t.envelopeId,
      accessVerified: false,
      ip,
      userAgent,
      now: new Date(),
    });
    expect((await getPicture("not-a-real-link", (await signatureFieldOf(ravi.id)).id)).status).toBe(404);
    expect((await getPicture(t.token, "not-a-box")).status).toBe(404);
    expect((await getPicture(t.token, (await signatureFieldOf(t.recipientId)).id)).status).toBe(404);
  });

  it("keeps a code-protected signer's view closed without the cookie, and open with it", async () => {
    const t = await sentSigningEnvelope("other-sigs-code", { requiresAccessCode: true, secondSigner: true });
    workspaces.push(t.staff.workspaceId);
    const ravi = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: "Wei Ming Lim" } });
    await consentAndSign(t.staff.workspaceId, t.envelopeId, ravi.id, false);
    const mei = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } });
    const fieldId = (await signatureFieldOf(ravi.id)).id;

    // Mei consents after passing the code, so the only thing left to vary is the cookie.
    await recordConsent(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId),
      envelopeId: t.envelopeId,
      accessVerified: true,
      ip,
      userAgent,
      now: new Date(),
    });
    expect((await getPicture(t.token, fieldId)).status).toBe(404);
    const value = makeAccessSessionValue(getEncryptionKey(), t.recipientId, mei.sessionVersion, Date.now());
    const cookie = accessCookieName(t.recipientId) + "=" + value;
    expect((await getPicture(t.token, fieldId, cookie)).status).toBe(200);
  });

  it("never lists or serves a box on a document that is not assigned to the signer", async () => {
    const staff = await makeVaultUser("other-sigs-split", SIGNING_GRANTS);
    workspaces.push(staff.workspaceId);
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
    const first = await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "Mei's copy.pdf", bytes: await makePdfBytes(["Made-up first text"]) } },
      visibility: "EVERYONE",
    });
    const second = await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "Ravi's copy.pdf", bytes: await makePdfBytes(["Made-up second text"]) } },
      visibility: "EVERYONE",
    });
    const { recipients } = await setEnvelopeRecipients(staff.ctx, {
      envelopeId,
      signingOrder: "PARALLEL",
      recipients: [
        { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [first.envelopeDocumentId] },
        { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", type: "SIGNER", documentIds: [second.envelopeDocumentId] },
      ],
    });
    await autoPlaceSignatureFields(staff.ctx, { envelopeId });
    // Auto-place gives every signer every document, and who signs what follows from the fields: split them again.
    await keepFieldsOff(staff.ctx, envelopeId, recipients[0]!.id, second.envelopeDocumentId);
    await keepFieldsOff(staff.ctx, envelopeId, recipients[1]!.id, first.envelopeDocumentId);
    await setEnvelopeDelivery(staff.ctx, {
      envelopeId,
      deliveryMethod: "SHARE_LINK",
      expiresAt: null,
      remindersEnabled: false,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      attachCertificate: true,
      saveToSharePoint: false,
    });
    const sent = await sendEnvelope(staff.ctx, { envelopeId });
    const meiId = recipients[0]!.id;
    const raviId = recipients[1]!.id;
    const token = tokenFromLink(sent.links.find((link) => link.recipientId === meiId)!.url);
    await consentAndSign(staff.workspaceId, envelopeId, raviId, false);
    await recordConsent(publicSigningCtx(staff.workspaceId, "Mei Ling Tan", meiId), { recipientId: meiId, sessionVersion: await sessionVersionOf(meiId), envelopeId, accessVerified: false, ip, userAgent, now: new Date() });

    const rows = await loadOtherSignatures(publicSigningCtx(staff.workspaceId, "Mei Ling Tan", meiId), { recipientId: meiId, accessVerified: true, now: new Date() });
    expect(rows).toEqual([]);
    expect((await getPicture(token, (await signatureFieldOf(raviId)).id)).status).toBe(404);
  });

  it("lists nothing and serves nothing once the envelope is voided", async () => {
    const t = await sentSigningEnvelope("other-sigs-void", { requiresAccessCode: false, secondSigner: true });
    workspaces.push(t.staff.workspaceId);
    const ravi = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: "Wei Ming Lim" } });
    await consentAndSign(t.staff.workspaceId, t.envelopeId, ravi.id, false);
    await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });

    const rows = await loadOtherSignatures(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId,
      accessVerified: true,
      now: new Date(),
    });
    expect(rows).toEqual([]);
    expect((await getPicture(t.token, (await signatureFieldOf(ravi.id)).id)).status).toBe(404);
    expect(await loadOtherSignatureFile(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
      recipientId: t.recipientId,
      fieldId: (await signatureFieldOf(ravi.id)).id,
      accessVerified: true,
      now: new Date(),
    })).toBeNull();
  });

  it("names the sender once the code is passed, and not before", async () => {
    const t = await sentSigningEnvelope("other-sigs-sender", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    const ctx = publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId);
    const input = { envelopeId: t.envelopeId, recipientId: t.recipientId };
    expect(await loadSignerSenderName(ctx, { ...input, accessVerified: false })).toBeNull();
    expect(await loadSignerSenderName(ctx, { ...input, accessVerified: true })).not.toBeNull();
  });

  it("refuses a sign or decline post on a code-protected link without the cookie: session when consent was given, conflict when not", async () => {
    const consented = await sentSigningEnvelope("other-sigs-session", { requiresAccessCode: true });
    workspaces.push(consented.staff.workspaceId);
    await recordConsent(publicSigningCtx(consented.staff.workspaceId, "Mei Ling Tan", consented.recipientId), {
      recipientId: consented.recipientId, sessionVersion: await sessionVersionOf(consented.recipientId),
      envelopeId: consented.envelopeId,
      accessVerified: true,
      ip,
      userAgent,
      now: new Date(),
    });
    const sessionRes = await postSign(consented.token);
    expect(new URL(sessionRes.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.get("msg")).toBe("session");
    const declineRes = await postDecline(consented.token);
    expect(new URL(declineRes.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.get("msg")).toBe("session");
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: consented.recipientId } })).status).not.toBe("DECLINED");

    const never = await sentSigningEnvelope("other-sigs-conflict", { requiresAccessCode: true });
    workspaces.push(never.staff.workspaceId);
    const conflictRes = await postSign(never.token);
    expect(new URL(conflictRes.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.get("msg")).toBe("conflict");
    const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: never.recipientId } });
    expect(row.status).not.toBe("SIGNED");
  });
});
