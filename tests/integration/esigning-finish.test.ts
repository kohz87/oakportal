import "./load-test-env";
import { deflateSync, crc32 } from "node:zlib";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import { db } from "@/lib/db/client";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { GET as statusGet } from "@/app/(public)/s/[token]/status/route";
import { GET as fileGet } from "@/app/(public)/s/[token]/files/[artifactId]/route";
import { GET as zipGet } from "@/app/(public)/s/[token]/files/route";
import { POST as codePost } from "@/app/(public)/s/[token]/code/route";
import { POST as verifyCodePost } from "@/app/(public)/s/[token]/verify-code/route";
import { hashAccessCode } from "@/server/esigning/public/hash-access-code";
import { requestAccessCode } from "@/server/esigning/public/request-access-code";
import { postSigningForm } from "./helpers/post-signing-form";
import { POST as savePost } from "@/app/(public)/s/[token]/save/route";
import { loadDraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { POST as signPost } from "@/app/(public)/s/[token]/sign/route";
import { accessCookieName } from "@/app/(public)/s/[token]/_lib/access-cookie-name";
import { makeAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { loadSignerFinish } from "@/server/esigning/public/load-signer-finish";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { unlockRecipient } from "@/server/esigning/unlock-recipient";
import { MAX_COMPLETION_ATTEMPTS } from "@/server/esigning/public/max-completion-attempts";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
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

// The finish screen after signing: what a signer sees, the files they may download, and how the page behaves while
// files are made. Mail goes to the outbox and files to a temporary folder; no link is printed.
// The completion work runs inline here instead of after the response, so the mail and files exist when the test looks.
vi.mock("@/lib/http/run-after-response", () => ({
  runAfterResponse: async (task: () => Promise<void>) => {
    await task();
  },
}));

const workspaces: string[] = [];
let storageDir = "";
const IP = "203.0.113.7";
const SECOND = "Wei Ming Lim";

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-finish-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// Both signers consent, then each signs; returns the links and the ids. The first signer may be left unsigned with `onlyFirst`.
async function signedEnvelope(label: string, options: { requiresAccessCode?: boolean; onlyFirst?: boolean } = {}) {
  const t = await sentSigningEnvelope(label, { requiresAccessCode: options.requiresAccessCode ?? false, secondSigner: true });
  workspaces.push(t.staff.workspaceId);
  const second = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: SECOND } });
  const ctxA = publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId);
  const ctxB = publicSigningCtx(t.staff.workspaceId, SECOND, second.id);
  for (const [ctx, recipientId] of [[ctxA, t.recipientId], [ctxB, second.id]] as const) {
    await recordConsent(ctx, { recipientId, sessionVersion: await sessionVersionOf(recipientId), envelopeId: t.envelopeId, accessVerified: true, ip: IP, userAgent: "vitest", now: new Date() });
  }
  const sign = async (ctx: typeof ctxA, recipientId: string, verified: boolean) =>
    submitSignature(ctx, { envelopeId: t.envelopeId, recipientId, signatureDataUrl: pngDataUrl(40, 20), inputs: await appliedBoxes(recipientId), accessVerified: verified, ip: IP, userAgent: "vitest", now: new Date() });
  await sign(ctxA, t.recipientId, true);
  if (!options.onlyFirst) await sign(ctxB, second.id, true);
  return { t, second, ctxA, ctxB };
}

const statusOf = (token: string, cookie?: string) =>
  statusGet(new Request(SIGNING_ORIGIN + "/s/" + token + "/status", { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({ token }) });
const fileOf = (token: string, artifactId: string, cookie?: string) =>
  fileGet(new Request(SIGNING_ORIGIN + "/s/" + token + "/files/" + artifactId, { headers: cookie ? { cookie } : {} }), {
    params: Promise.resolve({ token, artifactId }),
  });
const zipOf = (token: string, cookie?: string) =>
  zipGet(new Request(SIGNING_ORIGIN + "/s/" + token + "/files", { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({ token }) });

describe("the finish screen after signing", () => {
  it("after the first signature: waiting, one other person left, no files, and no names in the status", async () => {
    const { t, ctxA } = await signedEnvelope("finish-waiting", { onlyFirst: true });
    const finish = await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(finish?.phase).toBe("waiting");
    expect(finish?.othersLeft).toBe(1);
    expect(finish?.files).toEqual([]);
    const body = await (await statusOf(t.token)).text();
    expect(body).not.toContain(SECOND);
    expect(body).not.toContain("Share transfer");
    expect(JSON.parse(body)).toEqual({ stamp: expect.any(String), done: false });
  });

  it("after the second: ready, the names match the completion mail, each file is a PDF, and the zip holds them all", async () => {
    const { t, ctxA } = await signedEnvelope("finish-ready");
    const finish = await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(finish?.phase).toBe("ready");
    expect(finish?.files.length).toBeGreaterThan(0);
    const mail = await vi.waitFor(async () => {
      const found = await db.outboxEmail.findFirst({ where: { workspaceId: t.staff.workspaceId, to: { has: "mei.ling@kopi.example" } } });
      if (!found?.attachments) throw new Error("the completion mail is not queued yet");
      return found;
    });
    const mailNames = (mail.attachments as { name: string }[]).map((a) => a.name);
    expect(finish?.files.map((f) => f.name)).toEqual(expect.arrayContaining(mailNames));
    for (const file of finish?.files ?? []) {
      const res = await fileOf(t.token, file.artifactId, undefined);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");
      expect(new TextDecoder().decode((await res.arrayBuffer()).slice(0, 4))).toBe("%PDF");
    }
    const zip = await zipOf(t.token);
    expect(zip.status).toBe(200);
    const loaded = await JSZip.loadAsync(await zip.arrayBuffer());
    expect(Object.keys(loaded.files).sort()).toEqual([...(finish?.files ?? [])].map((f) => f.name).sort());
  });

  it("does not list or give a document the signer may not see, nor another envelope's file", async () => {
    const { t, ctxA } = await signedEnvelope("finish-scope");
    const other = await signedEnvelope("finish-other");
    await db.esigningEnvelopeDocument.updateMany({ where: { envelopeId: t.envelopeId }, data: { visibility: "SIGNERS_ONLY" } });
    await db.esigningRecipientDocument.deleteMany({ where: { envelopeId: t.envelopeId, recipientId: t.recipientId } });
    const finish = await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() });
    // Every stored version of the hidden document: the signed copy and the one with the certificate.
    const issued = await db.esigningIssuedArtifact.findMany({ where: { envelopeId: t.envelopeId, documentId: { not: null } } });
    expect(issued.length).toBeGreaterThan(0);
    for (const artifact of issued) {
      expect(finish?.files.map((f) => f.artifactId)).not.toContain(artifact.id);
      expect((await fileOf(t.token, artifact.id)).status).toBe(404);
    }
    const foreign = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId: other.t.envelopeId } });
    expect((await fileOf(t.token, foreign.id)).status).toBe(404);
  });

  it("a code-protected signer without the code sees neither the files nor the names; with the code, the files", async () => {
    const { t, ctxA } = await signedEnvelope("finish-code", { requiresAccessCode: true });
    const cookieName = accessCookieName(t.recipientId);
    expect(await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: false, now: new Date() })).toBeNull();
    const zipNoCode = await zipOf(t.token);
    expect(zipNoCode.status).toBe(303);
    expect(zipNoCode.headers.get("location")).toBe("/s/" + t.token);
    expect((await statusOf(t.token)).status).toBe(404);
    const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } });
    const cookie = cookieName + "=" + makeAccessSessionValue(getEncryptionKey(), t.recipientId, row.sessionVersion, Date.now());
    expect((await zipOf(t.token, cookie)).status).toBe(200);
  });

  it("a failed file build with attempts left says failed; at the maximum it says unavailable", async () => {
    const { t, ctxA } = await signedEnvelope("finish-failed");
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { pdfGenerationStatus: "FAILED", pdfGenerationAttempts: 1 } });
    expect((await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() }))?.phase).toBe("failed");
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { pdfGenerationAttempts: MAX_COMPLETION_ATTEMPTS } });
    expect((await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() }))?.phase).toBe("unavailable");
  });

  it("a voided envelope gives no finish screen and no downloads", async () => {
    const { t, ctxA } = await signedEnvelope("finish-void", { onlyFirst: true });
    await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId, reason: "Wrong client" });
    expect(await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() })).toBeNull();
    expect((await zipOf(t.token)).status).toBe(404);
  });

  it("a declined envelope gives no finish screen for the signer who signed before", async () => {
    const { t, second, ctxA } = await signedEnvelope("finish-declined", { onlyFirst: true });
    await declineToSign(publicSigningCtx(t.staff.workspaceId, SECOND, second.id), {
      envelopeId: t.envelopeId,
      recipientId: second.id, sessionVersion: await sessionVersionOf(second.id),
      reason: "Made-up reason",
      accessVerified: true,
      ip: IP,
      userAgent: "vitest",
      now: new Date(),
    });
    expect(await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() })).toBeNull();
  });

  it("lets a code signer who has signed get a new code for the files, and refuses one whose envelope was voided or who declined", async () => {
    const { t, ctxA } = await signedEnvelope("finish-new-code", { requiresAccessCode: true });
    const noticeOf = (res: Response) => new URL(res.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.get("msg");
    expect(noticeOf(await postSigningForm(codePost, t.token, "/code", {}))).toBe("code-sent");
    await db.esigningEnvelopeRecipient.update({
      where: { id: t.recipientId },
      data: { accessCodeHash: hashAccessCode("123456", t.recipientId), accessCodeExpiresAt: new Date(Date.now() + 600_000), accessCodeAttempts: 0 },
    });
    const verified = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "123456" });
    expect(noticeOf(verified)).toBe("code-ok");
    const cookie = (verified.headers.get("set-cookie") ?? "").split(";")[0]!;
    expect((await zipOf(t.token, cookie)).status).toBe(200);

    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "VOIDED" } });
    await expect(requestAccessCode(ctxA, { recipientId: t.recipientId, ip: null })).rejects.toThrow("no longer active");
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "COMPLETED" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: t.recipientId }, data: { status: "DECLINED" } });
    await expect(requestAccessCode(ctxA, { recipientId: t.recipientId, ip: null })).rejects.toThrow("no longer active");
  });

  it.each([
    ["in progress", true],
    ["completed", false],
  ])("lets staff unlock a signed signer who was locked out of the files (envelope %s)", async (_label, onlyFirst) => {
    const { t } = await signedEnvelope("finish-unlock-" + String(onlyFirst), { requiresAccessCode: true, onlyFirst });
    const noticeOf = (res: Response) => new URL(res.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.get("msg");
    const giveCode = () =>
      db.esigningEnvelopeRecipient.update({
        where: { id: t.recipientId },
        data: { accessCodeHash: hashAccessCode("123456", t.recipientId), accessCodeExpiresAt: new Date(Date.now() + 600_000) },
      });
    expect(noticeOf(await postSigningForm(codePost, t.token, "/code", {}))).toBe("code-sent");
    await giveCode();
    for (let attempt = 0; attempt < 5; attempt++) await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "000000" });
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).accessCodeAttempts).toBe(5);

    expect(await unlockRecipient(t.staff.ctx, { envelopeId: t.envelopeId, recipientId: t.recipientId })).toEqual({ ok: true });
    expect(noticeOf(await postSigningForm(codePost, t.token, "/code", {}))).toBe("code-sent");
    await giveCode();
    const verified = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "123456" });
    expect(noticeOf(verified)).toBe("code-ok");
    const cookie = (verified.headers.get("set-cookie") ?? "").split(";")[0]!;
    expect((await statusOf(t.token, cookie)).status).toBe(200);
    if (!onlyFirst) expect((await zipOf(t.token, cookie)).status).toBe(200);
  });

  it("downloads under the names the screen shows, with brackets, spaces and Chinese", async () => {
    const { t, ctxA } = await signedEnvelope("finish-names");
    const load = () => loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() });
    for (const name of ["Share transfer (final) [2026].pdf", "股份转让 协议.pdf"]) {
      const artifacts = await db.esigningIssuedArtifact.findMany({ where: { envelopeId: t.envelopeId, documentId: { not: null } } });
      await db.esigningEnvelopeDocument.updateMany({ where: { envelopeId: t.envelopeId }, data: { fileName: name } });
      await db.storedFile.updateMany({ where: { id: { in: artifacts.map((artifact) => artifact.storedFileId) } }, data: { name } });
      const files = (await load())?.files ?? [];
      const file = files.find((entry) => artifacts.some((artifact) => artifact.id === entry.artifactId))!;
      expect(file.name).toContain(name.replace(".pdf", ""));
      const sent = (await fileOf(t.token, file.artifactId)).headers.get("content-disposition") ?? "";
      expect(decodeURIComponent(sent.split("filename*=UTF-8''")[1] ?? "")).toBe(file.name);
      const zip = await zipOf(t.token);
      const zipName = decodeURIComponent((zip.headers.get("content-disposition") ?? "").split("filename*=UTF-8''")[1] ?? "");
      expect(zipName).toMatch(/^Signed documents .+\.zip$/);
      expect(Object.keys((await JSZip.loadAsync(await zip.arrayBuffer())).files)).toContain(file.name);
    }
  });

  it("sends a download that cannot be read back to the page with a notice", async () => {
    const { t, ctxA } = await signedEnvelope("finish-unreadable");
    const finish = await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() });
    const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { id: finish!.files[0]!.artifactId } });
    await db.storedFile.updateMany({ where: { id: artifact.storedFileId }, data: { storageKey: "made-up/missing.pdf" } });
    const logged = vi.spyOn(process.stdout, "write");
    try {
      for (const res of [await fileOf(t.token, artifact.id), await zipOf(t.token)]) {
        expect(res.status).toBe(303);
        expect(res.headers.get("location")).toContain("msg=failed");
      }
      const lines = logged.mock.calls.map((call) => String(call[0])).join("");
      expect(lines).toContain('"message":"signing download"');
      expect(lines).not.toContain(t.token);
    } finally {
      logged.mockRestore();
    }
  });

  it("keeps a code signer's session on signing, so the finish screen and its files follow", async () => {
    const t = await sentSigningEnvelope("finish-cookie", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    const ctx = publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId);
    await recordConsent(ctx, { recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId), envelopeId: t.envelopeId, accessVerified: true, ip: IP, userAgent: "vitest", now: new Date() });
    const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } });
    const cookie = accessCookieName(t.recipientId) + "=" + makeAccessSessionValue(getEncryptionKey(), t.recipientId, row.sessionVersion, Date.now());
    const res = await postSigningForm(signPost, t.token, "/sign", { signature: pngDataUrl(40, 20), ...(await appliedBoxes(t.recipientId, "field-")) }, { cookie });
    expect(res.headers.get("location")).toContain("msg=signed");
    expect(res.headers.get("set-cookie")).toContain(accessCookieName(t.recipientId) + "=");
  });

  it("runs the whole way: save, reload, sign with the restored signature, the second signer, finish and download", async () => {
    const t = await sentSigningEnvelope("finish-whole", { requiresAccessCode: false, secondSigner: true });
    workspaces.push(t.staff.workspaceId);
    const second = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId: t.envelopeId, name: SECOND } });
    const ctxA = publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId);
    const ctxB = publicSigningCtx(t.staff.workspaceId, SECOND, second.id);
    for (const [ctx, recipientId] of [[ctxA, t.recipientId], [ctxB, second.id]] as const) {
      await recordConsent(ctx, { recipientId, sessionVersion: await sessionVersionOf(recipientId), envelopeId: t.envelopeId, accessVerified: true, ip: IP, userAgent: "vitest", now: new Date() });
    }
    const { id: fieldId } = await db.esigningDocumentFieldDefinition.create({
      data: {
        workspaceId: t.staff.workspaceId,
        envelopeId: t.envelopeId,
        documentId: t.documentId,
        recipientId: t.recipientId,
        type: "TEXT",
        pageNumber: 1,
        xPercent: 0.1,
        yPercent: 0.1,
        widthPercent: 0.4,
        heightPercent: 0.05,
        label: "Role",
        sortOrder: 90,
      },
    });
    for (const [token, recipientId, ctx] of [[t.token, t.recipientId, ctxA], [t.otherToken!, second.id, ctxB]] as const) {
      const answer: Record<string, string> = recipientId === t.recipientId ? { ["field-" + fieldId]: "Draftword" } : {};
      const boxes = await appliedBoxes(recipientId, "field-");
      expect((await postSigningForm(savePost, token, "/save", { revision: "1", signature: pngDataUrl(40, 20), ...boxes, ...answer })).status).toBe(200);
      const draft = await loadDraftAnswers(ctx, { recipientId, accessVerified: true, now: new Date() });
      const final: Record<string, string> = recipientId === t.recipientId ? { ["field-" + fieldId]: "Finalword" } : {};
      const signed = await postSigningForm(signPost, token, "/sign", {
        signature: draft.signature,
        ...Object.fromEntries(Object.keys(boxes).map((key) => [key, draft.fields[key.slice("field-".length)] ?? ""])),
        ...final,
      });
      expect(signed.headers.get("location")).toContain("msg=signed");
    }
    const finish = await loadSignerFinish(ctxA, { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(finish?.phase).toBe("ready");
    expect((await zipOf(t.token)).status).toBe(200);
    // The signed PDF carries what was submitted, never the draft.
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    let printed = "";
    for (const file of finish?.files ?? []) {
      const bytes = await (await fileOf(t.token, file.artifactId)).arrayBuffer();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
      for (let n = 1; n <= doc.numPages; n++) {
        const content = await (await doc.getPage(n)).getTextContent();
        printed += content.items.map((item) => ("str" in item ? item.str : "")).join(" ") + " ";
      }
    }
    expect(printed).toContain("Finalword");
    expect(printed).not.toContain("Draftword");
  });
});
