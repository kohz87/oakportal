// The completion mail: one per address, the combined signed files attached (or linked when too large), the sender always included.
// Mail goes to the local outbox. Made-up people and addresses only. Mail text is checked with booleans, so a failure never prints a link.
import "./load-test-env";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { toAgentEnvelope } from "@/server/mcp/output/to-agent-envelope";
import { eventMailOutcome } from "@/server/esigning/event-mail-outcome";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { readSignedDownload } from "@/server/esigning/public/read-signed-download";
import { loadCompletedFiles } from "@/server/esigning/load-completed-files";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";
import { tokenFromLink } from "./helpers/token-from-link";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

// Only the switches the tests need. Passthrough by default; a test turns one on.
const state = vi.hoisted(() => ({ forceLarge: false, failCombine: false, holdAfter: false, held: [] as (() => Promise<void>)[] }));
// Stands in for Next's "after the response": while held, the task is kept instead of run.
vi.mock("@/lib/http/run-after-response", () => ({
  runAfterResponse: async (task: () => Promise<void>) => {
    if (state.holdAfter) state.held.push(task);
    else await task();
  },
}));
vi.mock("@/lib/mail/mail-attachments-fit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/mail/mail-attachments-fit")>();
  return {
    ...actual,
    mailAttachmentsFit: (...args: Parameters<typeof actual.mailAttachmentsFit>) => (state.forceLarge ? false : actual.mailAttachmentsFit(...args)),
  };
});
vi.mock("@/server/esigning/public/append-certificate-pages", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/esigning/public/append-certificate-pages")>();
  return {
    ...actual,
    appendCertificatePages: (...args: Parameters<typeof actual.appendCertificatePages>) =>
      state.failCombine ? Promise.reject(new Error("made-up combine failure")) : actual.appendCertificatePages(...args),
  };
});

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";
const RAVI = { name: "Ravi Kumar", email: "ravi@kopi.example" };
const CC = "accounts@kopi.example";
const EXTRA = "audit@kopi.example";

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let staffEmail: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-completion-mail-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});

beforeEach(async () => {
  staff = await makeVaultUser("esign-completion-mail", SIGNING_GRANTS);
  staffEmail = (await db.user.findUniqueOrThrow({ where: { id: staff.userId }, select: { email: true } })).email;
});

afterEach(async () => {
  state.forceLarge = false;
  state.failCombine = false;
  state.holdAfter = false;
  state.held.length = 0;
  vi.unstubAllEnvs();
  await deleteTestWorkspace(db, staff.workspaceId);
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// Sends an envelope to Ravi (signer), and the given CC and extra addresses, then has Ravi sign so it completes.
// The sender is the staff user (created by makeVaultUser).
async function completeEnvelope(options: { twice?: boolean; signer?: { name: string; email: string }; cc?: string[]; extra?: string[]; beforeSign?: () => Promise<void> } = {}) {
  const signer = options.signer ?? RAVI;
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } },
    visibility: "EVERYONE",
  });
  const documentIds = [added.envelopeDocumentId];
  if (options.twice) {
    const second = await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "share transfer.pdf", bytes: await makePdfBytes(["Another made-up text"]) } },
      visibility: "EVERYONE",
    });
    documentIds.push(second.envelopeDocumentId);
  }
  await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [
      { name: signer.name, email: signer.email, type: "SIGNER", documentIds },
      ...(options.cc ?? []).map((email) => ({ name: "Copy desk", email, type: "CC" as const, documentIds })),
    ],
  });
  await autoPlaceSignatureFields(staff.ctx, { envelopeId });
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
  await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { completionCopyEmails: options.extra ?? [] } });
  const sent = await sendEnvelope(staff.ctx, { envelopeId });
  await options.beforeSign?.();
  const link = await resolveSigningToken(tokenFromLink(sent.links[0]!.url));
  if (!link) throw new Error("The signing link did not resolve");
  const signing = publicSigningCtx(link.workspaceId, signer.name, link.recipientId);
  const now = new Date();
  await recordConsent(signing, { recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId), envelopeId, ip: "203.0.113.7", userAgent: "vitest", now });
  const done = await submitSignature(signing, {
    envelopeId,
    recipientId: link.recipientId,
    signatureDataUrl: PNG_DATA_URL,
    inputs: await appliedBoxes(link.recipientId),
    accessVerified: false,
    ip: "203.0.113.7",
    userAgent: "vitest",
    now,
  });
  if (!done.completed) throw new Error("The envelope did not complete");
  return { envelopeId };
}

const key = (address: string) => address.trim().toLowerCase();
const outboxRows = () => db.outboxEmail.findMany({ where: { workspaceId: staff.workspaceId }, orderBy: { createdAt: "asc" } });
const completionEvents = (envelopeId: string) =>
  db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: { in: ["EMAIL_SENT", "EMAIL_FAILED"] } } });

describe("completion mail", () => {
  it("sends one mail per address, each with the combined file, the attachments recorded, and the sender included", async () => {
    const { envelopeId } = await completeEnvelope({ cc: [CC], extra: [EXTRA] });
    const rows = await outboxRows();
    const addresses = rows.flatMap((row) => [...row.to, ...row.cc].map(key)).sort();
    expect(addresses).toEqual([RAVI.email, CC, EXTRA, staffEmail].map(key).sort());

    const combined = await db.esigningIssuedArtifact.findMany({ where: { envelopeId, kind: "DOCUMENT_WITH_CERTIFICATE" } });
    const stored = await db.storedFile.findMany({ where: { id: { in: combined.map((a) => a.storedFileId) } } });
    const expected = combined.map((a) => ({ name: stored.find((s) => s.id === a.storedFileId)!.name, storedFileId: a.storedFileId, size: a.byteSize }));
    expect(expected).toHaveLength(1);
    for (const row of rows) expect(row.attachments).toEqual(expected);

    // The .txt file holds the file itself, base64-encoded.
    const signerRow = rows.find((row) => row.to.map(key).includes(key(RAVI.email)))!;
    const txt = (await readFile(join(storageDir, "outbox", signerRow.id + ".txt"), "utf8")).replace(/\s+/g, "");
    const bytes = await new LocalDiskProvider().get(stored[0]!.storageKey);
    expect(txt.includes(Buffer.from(bytes).toString("base64"))).toBe(true);

    // The certificate is the last pages of the combined file.
    const signed = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "SIGNED_DOCUMENT" } });
    const certificate = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "CERTIFICATE" } });
    const signedStored = await new LocalDiskProvider().get((await db.storedFile.findUniqueOrThrow({ where: { id: signed.storedFileId } })).storageKey);
    const certStored = await new LocalDiskProvider().get((await db.storedFile.findUniqueOrThrow({ where: { id: certificate.storedFileId } })).storageKey);
    const combinedPages = (await PDFDocument.load(bytes)).getPageCount();
    expect(combinedPages - (await PDFDocument.load(signedStored)).getPageCount()).toBe((await PDFDocument.load(certStored)).getPageCount());
  });

  it("gives the sender one mail when the sender also signs", async () => {
    await completeEnvelope({ signer: { name: "Mei Ling Tan", email: staffEmail } });
    const rows = await outboxRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.to.map(key)).toEqual([key(staffEmail)]);
  });

  it("sends the sender no mail when the sender is no longer active before the last signature, and records it", async () => {
    const { envelopeId } = await completeEnvelope({
      beforeSign: async () => {
        await db.user.update({ where: { id: staff.userId }, data: { status: "DISABLED" } });
      },
    });
    const rows = await outboxRows();
    expect(rows.flatMap((row) => row.to.map(key))).not.toContain(key(staffEmail));
    const noSender = (await completionEvents(envelopeId)).filter((e) => eventMailOutcome(e.metadata).noSender);
    expect(noSender.map((e) => e.action)).toEqual(["EMAIL_FAILED"]);
  });

  it("links the combined files instead of attaching them when they are too large, and says so", async () => {
    state.forceLarge = true;
    const { envelopeId } = await completeEnvelope();
    const rows = await outboxRows();
    expect(rows.every((row) => row.attachments === null)).toBe(true);
    const signerRow = rows.find((row) => row.to.map(key).includes(key(RAVI.email)))!;
    expect(signerRow.textBody.includes("The files are too large to attach")).toBe(true);
    expect(signerRow.textBody.includes("https://sign.kopi.example/")).toBe(true);
    const events = (await completionEvents(envelopeId)).filter((e) => eventMailOutcome(e.metadata).mail === "completion");
    expect(events.some((e) => eventMailOutcome(e.metadata).noLinks)).toBe(false);

    // The first link works and serves the combined file.
    const query = new URL(/https:\/\/sign\.kopi\.example\/verify\/[^\s]+\/download\S+/.exec(signerRow.textBody)![0]).searchParams;
    const { certificateId } = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId }, select: { certificateId: true } });
    const got = await readSignedDownload({ certificateId, artifactId: query.get("a") ?? "", expiresAt: query.get("x") ?? "", signature: query.get("s") ?? "", now: new Date() });
    const combined = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "DOCUMENT_WITH_CERTIFICATE" } });
    expect(got !== null && createHash("sha256").update(got.bytes).digest("hex") === combined.sha256).toBe(true);
  });

  it("numbers two documents of one name the same in the mail, behind its links and on the envelope page", async () => {
    state.forceLarge = true;
    const { envelopeId } = await completeEnvelope({ twice: true });
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } });
    const listed = (await loadCompletedFiles(staff.ctx, envelope)).documents.map((file) => file.name);
    expect(listed).toEqual(["Share transfer (signed).pdf", "share transfer (signed) (2).pdf"]);

    const signerRow = (await outboxRows()).filter((row) => row.to.map(key).includes(key(RAVI.email))).at(-1)!;
    for (const name of listed) expect(signerRow.textBody).toContain(name);
    const downloaded: string[] = [];
    for (const [url] of signerRow.textBody.matchAll(/https:\/\/sign\.kopi\.example\/verify\/[^\s]+\/download\S+/g)) {
      const query = new URL(url).searchParams;
      const got = await readSignedDownload({ certificateId: envelope.certificateId, artifactId: query.get("a") ?? "", expiresAt: query.get("x") ?? "", signature: query.get("s") ?? "", now: new Date() });
      downloaded.push(got!.name);
    }
    expect(downloaded).toEqual(listed);
  });

  it("says links could not be made when no public address is set, and records noLinks", async () => {
    state.forceLarge = true;
    // The address is removed after sending: sending needs one to build the signing links.
    const { envelopeId } = await completeEnvelope({
      beforeSign: async () => {
        vi.stubEnv("APP_PUBLIC_URL", "");
        vi.stubEnv("APP_URL", "");
      },
    });
    const rows = await outboxRows();
    const signerRow = rows.find((row) => row.to.map(key).includes(key(RAVI.email)))!;
    expect(signerRow.textBody.includes("The files are too large to attach")).toBe(true);
    expect(signerRow.textBody.includes("download links could not be made")).toBe(true);
    const own = rows.find((row) => row.to.map(key).includes(key(staffEmail)) && row.textBody.includes("too large to attach"))!;
    expect(own.textBody.includes("Download them from the envelope's page in Oakportal.")).toBe(true);
    const events = (await completionEvents(envelopeId)).filter((e) => eventMailOutcome(e.metadata).mail === "completion");
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((e) => eventMailOutcome(e.metadata).noLinks === true)).toBe(true);
  });

  it("completes and mails the signed copy and the certificate when the combined file cannot be made", async () => {
    state.failCombine = true;
    const { envelopeId } = await completeEnvelope();
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId }, select: { status: true } });
    expect(envelope.status).toBe("COMPLETED");
    expect(await db.esigningIssuedArtifact.count({ where: { envelopeId, kind: "DOCUMENT_WITH_CERTIFICATE" } })).toBe(0);
    const rows = await outboxRows();
    const signerRow = rows.find((row) => row.to.map(key).includes(key(RAVI.email)))!;
    const kinds = await db.esigningIssuedArtifact.findMany({ where: { envelopeId, kind: { in: ["SIGNED_DOCUMENT", "CERTIFICATE"] } } });
    const storedIds = kinds.map((a) => a.storedFileId).sort();
    expect(((signerRow.attachments as { storedFileId: string }[]) ?? []).map((a) => a.storedFileId).sort()).toEqual(storedIds);
  });

  it("finishes the last signature before any completion mail goes: the mails follow the response", async () => {
    state.holdAfter = true;
    const { envelopeId } = await completeEnvelope();
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId }, select: { pdfGenerationStatus: true } });
    expect(envelope.pdfGenerationStatus).toBe("COMPLETED");
    expect(await outboxRows()).toHaveLength(0);
    expect(state.held).toHaveLength(1);
    await state.held[0]!();
    expect(await outboxRows()).toHaveLength(2);
  });

  it("tells the staff page who the sender is, and never an agent", async () => {
    const { envelopeId } = await completeEnvelope();
    const view = await getEnvelope(staff.ctx, { envelopeId });
    expect(view.sender?.email).toBe(staffEmail);
    expect(JSON.stringify(toAgentEnvelope(view)).includes(staffEmail)).toBe(false);
  });
});
