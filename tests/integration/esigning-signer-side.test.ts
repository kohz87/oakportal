import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { POST as consentPost } from "@/app/(public)/s/[token]/consent/route";
import { POST as signPost } from "@/app/(public)/s/[token]/sign/route";
import { db } from "@/lib/db/client";
import { AppError } from "@/lib/errors";
import { readStoredFile } from "@/lib/storage/read-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { eventMailOutcome } from "@/server/esigning/event-mail-outcome";
import { decodeSignaturePng } from "@/server/esigning/public/decode-signature-png";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { FieldProblemsError } from "@/server/esigning/public/field-problems-error";
import { buildCertificateInput } from "@/server/esigning/public/build-certificate-input";
import { loadCompletionBundle } from "@/server/esigning/public/load-completion-bundle";
import { loadSignerDocumentFile } from "@/server/esigning/public/load-signer-document-file";
import { loadSignerNextSteps, NO_NEXT_STEPS } from "@/server/esigning/public/load-signer-next-steps";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { normaliseSignaturePng } from "@/server/esigning/public/normalise-signature-png";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { appliedBoxes } from "./helpers/applied-boxes";

// Signer-side behaviour: the initials pad, the decline mail outcome, the void after a signature, what the finished page
// may promise, and the completion mail with no public address. Made-up people and addresses only. No test prints a
// signing link or token, so failure messages never carry one.

const mail = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return { ...real, sendMail: (...args: unknown[]) => mail.send(...args) };
});

const ORIGIN = "https://sign.kopi.example";
const GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];
const SIGNERS = [
  { name: "Mei Ling Tan", email: "mei.ling@kopi.example" },
  { name: "Wei Ming Lim", email: "wei.ming@kopi.example" },
];
const WIDTH = 600;
const HEIGHT = 180;
const workspaces: string[] = [];
let storageDir: string;
let labelCount = 0;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-signer-side-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = ORIGIN;
  mail.send.mockResolvedValue({ id: "outbox-1", mode: "outbox" });
});

// Mail that would leave, unless a test says otherwise: the transport is only chosen by this, sendMail itself is mocked.
beforeEach(() => {
  vi.stubEnv("MAIL_MODE", "smtp");
});

afterEach(() => {
  vi.unstubAllEnvs();
  mail.send.mockReset();
  mail.send.mockResolvedValue({ id: "outbox-1", mode: "outbox" });
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  return doc.save();
}

const tokenFrom = (url: string) => decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));

// A stroke across a blank canvas: visibly different for each row it starts on, and enough ink to pass the blank check.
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

// Every picture drawn on page one: how far down the page its middle sits (0 to 1), and whether its ink is in the top half.
async function imagesOnFirstPage(bytes: Uint8Array): Promise<{ fromTop: number; strokeHigh: boolean }[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0, isOffscreenCanvasSupported: false }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  const pageHeight = page.getViewport({ scale: 1 }).height;
  type Matrix = number[];
  const times = (m: Matrix, n: Matrix): Matrix => [
    m[0]! * n[0]! + m[2]! * n[1]!,
    m[1]! * n[0]! + m[3]! * n[1]!,
    m[0]! * n[2]! + m[2]! * n[3]!,
    m[1]! * n[2]! + m[3]! * n[3]!,
    m[0]! * n[4]! + m[2]! * n[5]! + m[4]!,
    m[1]! * n[4]! + m[3]! * n[5]! + m[5]!,
  ];
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];
  const saved: Matrix[] = [];
  const out: { fromTop: number; strokeHigh: boolean }[] = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    if (fn === pdfjs.OPS.save) saved.push(matrix);
    else if (fn === pdfjs.OPS.restore) matrix = saved.pop() ?? matrix;
    else if (fn === pdfjs.OPS.transform) matrix = times(matrix, args as Matrix);
    else if (fn === pdfjs.OPS.paintImageXObject) {
      const image = await new Promise<{ width: number; height: number; data: Uint8Array }>((resolve) => page.objs.get(args[0], resolve));
      const channels = image.data.length / (image.width * image.height);
      // The stroke is dark blue on nothing: the first pixel that is not blank or white says which half holds the ink.
      let firstInked = -1;
      for (let p = 0; firstInked < 0 && p < image.width * image.height; p++) {
        const at = p * channels;
        const blank = channels === 4 && image.data[at + 3] === 0;
        if (!blank && image.data[at]! < 128) firstInked = Math.floor(p / image.width);
      }
      // The picture fills the unit square, so its middle is at (0.5, 0.5).
      const middleY = matrix[1]! * 0.5 + matrix[3]! * 0.5 + matrix[5]!;
      out.push({ fromTop: 1 - middleY / pageHeight, strokeHigh: firstInked >= 0 && firstInked < image.height / 2 });
    }
  }
  return out;
}

// A sent envelope with one signature field per signer (made up names); each signer's link token comes back with the ids.
async function sentEnvelope(options: { signers?: number; order?: "SEQUENTIAL" | "PARALLEL"; deliveryMethod?: "SHARE_LINK" | "EMAIL"; initials?: boolean } = {}) {
  labelCount += 1;
  const staff = await makeVaultUser("signer-side-" + labelCount, GRANTS);
  workspaces.push(staff.workspaceId);
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await pdf() } },
    visibility: "EVERYONE",
  });
  const { recipients } = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: options.order ?? "SEQUENTIAL",
    recipients: SIGNERS.slice(0, options.signers ?? 1).map((s) => ({ ...s, type: "SIGNER", documentIds: [added.envelopeDocumentId] })),
  });
  await autoPlaceSignatureFields(staff.ctx, { envelopeId });
  if (options.initials) {
    // An INITIALS field on the same page and size as each signer's SIGNATURE field, near the top of the page.
    const signatures = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, type: "SIGNATURE" } });
    for (const s of signatures) {
      await db.esigningDocumentFieldDefinition.create({
        data: {
          workspaceId: s.workspaceId,
          envelopeId: s.envelopeId,
          documentId: s.documentId,
          recipientId: s.recipientId,
          type: "INITIALS",
          pageNumber: s.pageNumber,
          xPercent: s.xPercent,
          yPercent: 0.2,
          widthPercent: s.widthPercent,
          heightPercent: s.heightPercent,
          sortOrder: 99,
        },
      });
    }
  }
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    deliveryMethod: options.deliveryMethod ?? "SHARE_LINK",
    expiresAt: null,
    remindersEnabled: false,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    saveToSharePoint: false,
  });
  const sent = await sendEnvelope(staff.ctx, { envelopeId });
  const signers = recipients.map((r) => ({
    id: r.id,
    token: tokenFrom(sent.links.find((l) => l.recipientId === r.id)!.url),
  }));
  return { staff, ws: staff.workspaceId, envelopeId, documentId: added.envelopeDocumentId, signers };
}

// A form post to a signing route, the way the signing page sends it.
function postForm(route: (request: Request, context: { params: Promise<{ token: string }> }) => Promise<Response>, token: string, path: string, fields: Record<string, string>) {
  const body = new URLSearchParams(fields).toString();
  const request = new Request(ORIGIN + "/s/" + encodeURIComponent(token) + path, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "content-length": String(new TextEncoder().encode(body).byteLength),
    },
    body,
  });
  return route(request, { params: Promise.resolve({ token }) });
}

describe("separate initials image", () => {
  it("stores the initials as their own file, apart from the signature", async () => {
    const t = await sentEnvelope({ initials: true });
    const [mei] = t.signers;
    await postForm(consentPost, mei!.token, "/consent", {});
    const sig = pngUrl(strokeCanvas(40));
    const init = pngUrl(strokeCanvas(120));
    await submitSignature(publicSigningCtx(t.ws, "Signer", mei!.id), {
      envelopeId: t.envelopeId,
      recipientId: mei!.id,
      signatureDataUrl: sig, initialsDataUrl: init,
      inputs: await appliedBoxes(mei!.id),
      accessVerified: true,
      ip: null,
      userAgent: null,
      now: new Date(),
    });
    const values = await db.esigningDocumentFieldValue.findMany({
      where: { recipientId: mei!.id },
      include: { fieldDefinition: { select: { type: true } } },
    });
    const sigValue = values.find((v) => v.fieldDefinition.type === "SIGNATURE");
    const initValue = values.find((v) => v.fieldDefinition.type === "INITIALS");
    expect(sigValue?.signatureFileId).toBeTruthy();
    expect(initValue?.signatureFileId).toBeTruthy();
    expect(initValue?.signatureFileId === sigValue?.signatureFileId).toBe(false);
    const storedSig = await readStoredFile(t.staff.ctx, sigValue!.signatureFileId!);
    const storedInit = await readStoredFile(t.staff.ctx, initValue!.signatureFileId!);
    expect(Buffer.from(storedSig.bytes).equals(Buffer.from(normaliseSignaturePng(decodeSignaturePng(sig))))).toBe(true);
    expect(Buffer.from(storedInit.bytes).equals(Buffer.from(normaliseSignaturePng(decodeSignaturePng(init))))).toBe(true);
  });

  it("refuses an old form that posts only the signature, and records nothing", async () => {
    const t = await sentEnvelope({ initials: true });
    const [mei] = t.signers;
    await postForm(consentPost, mei!.token, "/consent", {});
    const signatureBox = await db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { recipientId: mei!.id, type: "SIGNATURE" } });
    const res = await postForm(signPost, mei!.token, "/sign", { signature: pngUrl(strokeCanvas(40)), ["field-" + signatureBox.id]: "on" });
    const location = new URL(res.headers.get("location") ?? "", ORIGIN);
    expect(location.searchParams.get("msg")).toBe("check");
    expect((location.searchParams.get("f") ?? "").endsWith(".initials")).toBe(true);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } })).status).not.toBe("SIGNED");
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: mei!.id } })).toBe(0);
  });

  it("refuses initials that are blank or not a PNG, and never signs", async () => {
    const t = await sentEnvelope({ initials: true });
    const [mei] = t.signers;
    await postForm(consentPost, mei!.token, "/consent", {});
    const ctx = publicSigningCtx(t.ws, "Signer", mei!.id);
    const base = { envelopeId: t.envelopeId, recipientId: mei!.id, signatureDataUrl: pngUrl(strokeCanvas(40)), inputs: await appliedBoxes(mei!.id), accessVerified: true, ip: null, userAgent: null, now: new Date() };
    const blank = pngUrl(new Uint8Array(WIDTH * HEIGHT * 4));
    const notPng = "data:image/png;base64," + Buffer.from("hello").toString("base64");
    for (const initialsDataUrl of [blank, notPng]) {
      const caught: unknown = await submitSignature(ctx, { ...base, initialsDataUrl }).catch((err: unknown) => err);
      expect(caught).toBeInstanceOf(FieldProblemsError);
      expect((caught as FieldProblemsError).problems.map((p) => p.why)).toEqual(["initials"]);
    }
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } })).status).not.toBe("SIGNED");
  });

  it("signs an initials-only envelope with initials alone, and refuses a signature alone", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    await db.esigningDocumentFieldDefinition.updateMany({ where: { envelopeId: t.envelopeId, type: "SIGNATURE" }, data: { type: "INITIALS" } });
    await postForm(consentPost, mei!.token, "/consent", {});
    const ctx = publicSigningCtx(t.ws, "Signer", mei!.id);
    const base = { envelopeId: t.envelopeId, recipientId: mei!.id, inputs: await appliedBoxes(mei!.id), accessVerified: true, ip: null, userAgent: null, now: new Date() };
    const refused: unknown = await submitSignature(ctx, { ...base, signatureDataUrl: pngUrl(strokeCanvas(40)), initialsDataUrl: null }).catch((err: unknown) => err);
    expect(refused).toBeInstanceOf(FieldProblemsError);
    await submitSignature(ctx, { ...base, signatureDataUrl: null, initialsDataUrl: pngUrl(strokeCanvas(120)) });
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } })).status).toBe("SIGNED");
  });
});

describe("the issued PDF", () => {
  it("shows the initials image in the Initials box and the signature in the Signature box", async () => {
    const t = await sentEnvelope({ initials: true });
    const [mei] = t.signers;
    await postForm(consentPost, mei!.token, "/consent", {});
    // The signature's stroke sits high in its picture and the initials' low, so the two can be told apart on the page.
    await submitSignature(publicSigningCtx(t.ws, "Signer", mei!.id), {
      envelopeId: t.envelopeId, recipientId: mei!.id, signatureDataUrl: pngUrl(strokeCanvas(30)), initialsDataUrl: pngUrl(strokeCanvas(140)), inputs: await appliedBoxes(mei!.id), accessVerified: true, ip: null, userAgent: null, now: new Date(),
    });
    const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId: t.envelopeId, kind: "SIGNED_DOCUMENT" } });
    const images = await imagesOnFirstPage((await readStoredFile(t.staff.ctx, artifact.storedFileId)).bytes);
    const fields = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId: t.envelopeId, type: { in: ["SIGNATURE", "INITIALS"] } } });
    expect(images.length).toBe(2);
    for (const field of fields) {
      const inBox = images.filter((image) => image.fromTop >= field.yPercent && image.fromTop <= field.yPercent + field.heightPercent);
      expect(inBox.map((image) => image.strokeHigh)).toEqual([field.type === "SIGNATURE"]);
    }
  });
});

describe("decline and the mail to the sender", () => {
  it("records a sent decline notice when the mail left by SMTP", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    mail.send.mockResolvedValueOnce({ id: "smtp-1", mode: "smtp" });
    await declineToSign(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, reason: "The price is wrong", accessVerified: true, ip: null, userAgent: null, now: new Date() });
    const sent = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId, action: "EMAIL_SENT" } });
    expect(sent.length).toBe(1);
    expect(sent[0]!.recipientId).toBeNull();
    expect(eventMailOutcome(sent[0]!.metadata).mail).toBe("decline");
    const steps = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect(steps.senderToldOfDecline).toBe(true);
  });

  it("records a decline notice kept in the outbox as not emailed, because email is not set up", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    await declineToSign(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, reason: "The price is wrong", accessVerified: true, ip: null, userAgent: null, now: new Date() });
    const failed = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId, action: "EMAIL_FAILED" } });
    expect(failed.length).toBe(1);
    expect(eventMailOutcome(failed[0]!.metadata)).toEqual({ mail: "decline", maybeSent: false, notEmailed: true });
    const steps = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect(steps.senderToldOfDecline).toBe(false);
  });

  it("still declines when the mail throws, and records the failure", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    mail.send.mockRejectedValueOnce(new Error("Mail server refused the message"));
    await declineToSign(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, reason: "The price is wrong", accessVerified: true, ip: null, userAgent: null, now: new Date() });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: t.envelopeId } })).status).toBe("DECLINED");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId: t.envelopeId, action: "EMAIL_FAILED" } })).toBe(1);
  });

  it("records a mail that may have been sent as sent, with maybeSent", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    mail.send.mockRejectedValueOnce(new AppError("The mail may have gone out", "MAIL_GRAPH_MAYBE_SENT", 502));
    await declineToSign(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, reason: "The price is wrong", accessVerified: true, ip: null, userAgent: null, now: new Date() });
    const sent = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId, action: "EMAIL_SENT" } });
    expect(sent.length).toBe(1);
    expect(eventMailOutcome(sent[0]!.metadata)).toEqual({ mail: "decline", maybeSent: true });
    const steps = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect(steps.senderToldOfDecline).toBe(false);
  });
});

describe("void after a signer has signed", () => {
  it("keeps the signed signer's link and state, and cuts off documents and the other link", async () => {
    const t = await sentEnvelope({ signers: 2, order: "PARALLEL" });
    const [mei, wei] = t.signers;
    await postForm(consentPost, mei!.token, "/consent", {});
    await submitSignature(publicSigningCtx(t.ws, "Signer", mei!.id), {
      envelopeId: t.envelopeId, recipientId: mei!.id, signatureDataUrl: pngUrl(strokeCanvas(40)), inputs: await appliedBoxes(mei!.id), accessVerified: true, ip: null, userAgent: null, now: new Date(),
    });
    await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    expect((await resolveSigningToken(mei!.token)) !== null).toBe(true);
    const session = await loadSigningSession(publicSigningCtx(t.ws, "Signer", mei!.id), { recipientId: mei!.id, accessVerified: true, now: new Date() });
    expect(session.state).toBe("voided");
    const file = await loadSignerDocumentFile(publicSigningCtx(t.ws, "Signer", mei!.id), { recipientId: mei!.id, documentId: t.documentId, accessVerified: true, now: new Date() });
    expect(file).toBeNull();
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } })).accessTokenEncrypted === null).toBe(true);
    expect((await resolveSigningToken(wei!.token)) === null).toBe(true);
  });
});

describe("what the finished page may promise", () => {
  it("promises a copy by email only when the completion mail will reach the signer", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    const steps = () => loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect((await steps()).copyByEmail).toBe(true);
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { notifySignersOnCompletion: false } });
    expect((await steps()).copyByEmail).toBe(false);
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { completionCopyEmails: [SIGNERS[0]!.email] } });
    expect((await steps()).copyByEmail).toBe(true);
    // The files are attached, so no public address is needed.
    vi.stubEnv("APP_PUBLIC_URL", "");
    vi.stubEnv("APP_URL", "");
    expect((await steps()).copyByEmail).toBe(true);
    // A signer who is the sender is promised one with every signer and extra copy off.
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { completionCopyEmails: [] } });
    expect((await steps()).copyByEmail).toBe(false);
    const sender = await db.user.findUniqueOrThrow({ where: { id: t.staff.userId }, select: { email: true } });
    await db.esigningEnvelopeRecipient.update({ where: { id: mei!.id }, data: { email: sender.email.toUpperCase() } });
    expect((await steps()).copyByEmail).toBe(true);
  });

  it("promises no email through the local outbox, which delivers nothing", async () => {
    const t = await sentEnvelope({ deliveryMethod: "EMAIL" });
    const [mei] = t.signers;
    const steps = () => loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect(await steps()).toMatchObject({ copyByEmail: true, linkByEmail: true });
    vi.stubEnv("MAIL_MODE", "outbox");
    expect(await steps()).toMatchObject({ copyByEmail: false, linkByEmail: false });
  });

  it("promises no email to a signer with no address", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { deliveryMethod: "EMAIL" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: mei!.id }, data: { email: null } });
    const steps = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect(steps).toMatchObject({ copyByEmail: false, linkByEmail: false });
    expect(steps.senderName).toBeTruthy();
  });

  it("names the firm, not the sender, once the sender is no longer an active member", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    const { createdById } = await db.esigningEnvelope.findFirstOrThrow({ where: { id: t.envelopeId } });
    const sender = await db.user.findFirstOrThrow({ where: { id: createdById }, select: { name: true } });
    const firm = await db.workspace.findFirstOrThrow({ where: { id: t.ws }, select: { name: true } });
    const senderName = async () =>
      (await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true })).senderName;
    expect(sender.name === firm.name).toBe(false);
    expect(await senderName()).toBe(sender.name);
    await db.membership.updateMany({ where: { workspaceId: t.ws, userId: createdById }, data: { status: "SUSPENDED" } });
    expect(await senderName()).toBe(firm.name);
  });

  it("promises a link by email only for an envelope sent by email", async () => {
    const shared = await sentEnvelope();
    const [sharedMei] = shared.signers;
    const sharedSteps = await loadSignerNextSteps(publicSigningCtx(shared.ws, "Signer", sharedMei!.id), { envelopeId: shared.envelopeId, recipientId: sharedMei!.id, accessVerified: true });
    expect(sharedSteps.linkByEmail).toBe(false);
    const byEmail = await sentEnvelope({ deliveryMethod: "EMAIL" });
    const [emailMei] = byEmail.signers;
    const emailSteps = await loadSignerNextSteps(publicSigningCtx(byEmail.ws, "Signer", emailMei!.id), { envelopeId: byEmail.envelopeId, recipientId: emailMei!.id, accessVerified: true });
    expect(emailSteps.linkByEmail).toBe(true);
  });

  it("names no sender to a code-protected signer who has not passed the code", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    await db.esigningEnvelopeRecipient.update({ where: { id: mei!.id }, data: { requiresAccessCode: true } });
    const closed = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: false });
    expect(closed.senderName).toBeNull();
    const open = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: mei!.id, accessVerified: true });
    expect(typeof open.senderName).toBe("string");
  });

  it("promises nothing for a recipient who is not on the envelope", async () => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    const steps = await loadSignerNextSteps(publicSigningCtx(t.ws, "Signer", mei!.id), { envelopeId: t.envelopeId, recipientId: "no-such-recipient", accessVerified: true });
    expect(steps).toEqual(NO_NEXT_STEPS);
  });
});

describe("completion with no public address", () => {
  it.each([
    ["smtp", "EMAIL_SENT"],
    ["outbox", "EMAIL_FAILED"],
  ])("records one event per completion mail, none short of links as the files are attached (mail by %s), and the certificate leaves them out", async (mode, action) => {
    const t = await sentEnvelope();
    const [mei] = t.signers;
    await postForm(consentPost, mei!.token, "/consent", {});
    vi.stubEnv("APP_PUBLIC_URL", "");
    vi.stubEnv("APP_URL", "");
    mail.send.mockResolvedValue({ id: "made-up-1", mode });
    await submitSignature(publicSigningCtx(t.ws, "Signer", mei!.id), {
      envelopeId: t.envelopeId, recipientId: mei!.id, signatureDataUrl: pngUrl(strokeCanvas(40)), inputs: await appliedBoxes(mei!.id), accessVerified: true, ip: null, userAgent: null, now: new Date(),
    });
    const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId, action: { in: ["EMAIL_SENT", "EMAIL_FAILED"] } } });
    // The signer and the sender.
    const outcome = { mail: "completion", maybeSent: false, ...(mode === "outbox" ? { notEmailed: true } : {}) };
    expect(events.map((e) => [e.action, { ...eventMailOutcome(e.metadata), to: undefined }])).toEqual([
      [action, { ...outcome, to: undefined }],
      [action, { ...outcome, to: undefined }],
    ]);
    const input = buildCertificateInput(await loadCompletionBundle(t.staff.ctx, t.envelopeId), [], new Date());
    expect(JSON.stringify(input.events).includes("EMAIL_")).toBe(false);
  });
});
