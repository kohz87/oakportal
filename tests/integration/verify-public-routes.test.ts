import "./load-test-env";
import { createHash } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { readStoredFile } from "@/lib/storage/read-file";
import { GET as downloadGet } from "@/app/(public)/verify/[id]/download/route";
import { POST as checkPost } from "@/app/(public)/verify/[id]/check/route";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { buildDownloadUrl } from "@/server/esigning/public/build-download-url";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

// The certificate page's two POST and GET routes: the PDF hash check and the signed download. Each refuses a bad
// certificate id, a bad or tampered link, and answers the same way whatever the cause.
const ORIGIN = "https://sign.kopi.example";
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";
const ip = "203.0.113.7";
const userAgent = "vitest";
const GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];

let fx: Awaited<ReturnType<typeof completedEnvelope>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = ORIGIN;
  fx = await completedEnvelope();
}, 120_000);

afterAll(async () => {
  await deleteTestWorkspace(db, fx.staff.workspaceId);
  delete process.env.APP_PUBLIC_URL;
});

// A File of the given bytes (a copy of the buffer, so the type is a plain ArrayBuffer).
const asFile = (bytes: Uint8Array, name: string, type: string) => new File([bytes.slice().buffer], name, { type });

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const tokenFrom = (url: string) => decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));

async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  return doc.save();
}

// One signer signs a made-up engagement letter, so the envelope completes and the signed copy and certificate exist.
async function completedEnvelope() {
  const staff = await makeVaultUser("verify-routes", GRANTS);
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Engagement letter 2026", companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Engagement letter.pdf", bytes: await pdf() } },
    visibility: "EVERYONE",
  });
  await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [added.envelopeDocumentId] }],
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
  const sent = await sendEnvelope(staff.ctx, { envelopeId });
  const link = (await resolveSigningToken(tokenFrom(sent.links[0]!.url)))!;
  const ctx = publicSigningCtx(link.workspaceId, "Mei Ling Tan", link.recipientId);
  const now = new Date();
  await recordConsent(ctx, { recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId), envelopeId, accessVerified: false, ip, userAgent, now });
  await submitSignature(ctx, {
    envelopeId,
    recipientId: link.recipientId,
    signatureDataUrl: PNG_DATA_URL,
    inputs: await appliedBoxes(link.recipientId),
    accessVerified: false,
    ip,
    userAgent,
    now,
  });

  const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
  const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "SIGNED_DOCUMENT" } });
  const signedBytes = (await readStoredFile(staff.ctx, artifact.storedFileId)).bytes;
  // The link a mail carries when the files are too large to attach, and that mails already sent hold.
  const downloadUrl = new URL(buildDownloadUrl(ORIGIN, envelope.certificateId as string, artifact.id, Date.now()));
  return {
    staff,
    certificateId: envelope.certificateId as string,
    status: envelope.status,
    signedBytes,
    signedSha: artifact.sha256,
    downloadUrl,
  };
}

// The check POST: a multipart body with the file, the Content-Length the route requires (or a stated one).
async function checkRequest(id: string, file: File | null, contentLength?: string): Promise<Response> {
  const form = new FormData();
  if (file) form.set("file", file);
  const encoded = new Response(form);
  const body = new Uint8Array(await encoded.arrayBuffer());
  const headers: Record<string, string> = {
    "content-type": encoded.headers.get("content-type") ?? "",
    "content-length": contentLength ?? String(body.byteLength),
  };
  return checkPost(new Request(ORIGIN + "/verify/" + id + "/check", { method: "POST", headers, body }), {
    params: Promise.resolve({ id }),
  });
}

function downloadRequest(id: string, url: URL, headers: Record<string, string> = {}): Promise<Response> {
  return downloadGet(new Request(url.toString(), { headers }), { params: Promise.resolve({ id }) });
}

describe("POST /verify/[id]/check", () => {
  it("answers 404 for an unknown or malformed certificate id", async () => {
    const file = asFile(fx.signedBytes, "copy.pdf", "application/pdf");
    expect((await checkRequest("OAK-ZZZZ-ZZZZ", file)).status).toBe(404);
    expect((await checkRequest("not-a-certificate", file)).status).toBe(404);
  });

  it("refuses an oversize declared body before it reads any of it", async () => {
    const file = asFile(fx.signedBytes, "copy.pdf", "application/pdf");
    const res = await checkRequest(fx.certificateId, file, "999999999");
    expect(res.status).toBe(413);
  });

  it("answers invalid for a file that is not a PDF, and match or nomatch for the signed copy", async () => {
    const png = new File([new Uint8Array(makePngBytes(40, 40))], "statement.png", { type: "image/png" });
    const notPdf = await checkRequest(fx.certificateId, png);
    expect(notPdf.status).toBe(303);
    expect(notPdf.headers.get("location")).toContain("check=invalid");

    const copy = asFile(fx.signedBytes, "copy.pdf", "application/pdf");
    const match = await checkRequest(fx.certificateId, copy);
    expect(match.headers.get("location")).toContain("check=match");

    const altered = asFile(new Uint8Array([...fx.signedBytes, 0]), "copy.pdf", "application/pdf");
    const nomatch = await checkRequest(fx.certificateId, altered);
    expect(nomatch.headers.get("location")).toContain("check=nomatch");
  });

  it("checks a PDF larger than the upload limit, as a signed copy with its certificate can be", async () => {
    const large = new Uint8Array(26 * 1024 * 1024);
    large.set(new TextEncoder().encode("%PDF-1.7\n"));
    const res = await checkRequest(fx.certificateId, asFile(large, "large.pdf", "application/pdf"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("check=nomatch");
  });
});

function expectLinkNotWorking(res: Response) {
  expect(res.status).toBe(303);
  expect(res.headers.get("location")).toBe("/verify/link-not-working");
}

describe("GET /verify/[id]/download", () => {
  it("answers 403 to a server action call and redirects a malformed id to the explaining page", async () => {
    const res = await downloadRequest(fx.certificateId, fx.downloadUrl, { "next-action": "abc123" });
    expect(res.status).toBe(403);
    const malformed = await downloadRequest("not-a-certificate", fx.downloadUrl);
    expectLinkNotWorking(malformed);
  });

  it("redirects a link with no signed query or a tampered signature, serving no PDF", async () => {
    const bare = new URL(ORIGIN + "/verify/" + fx.certificateId + "/download");
    expectLinkNotWorking(await downloadRequest(fx.certificateId, bare));

    const tampered = new URL(fx.downloadUrl.toString());
    tampered.searchParams.set("s", "x".repeat(43));
    const res = await downloadRequest(fx.certificateId, tampered);
    expectLinkNotWorking(res);
    expect(await res.text()).not.toContain("%PDF");
  });

  it("serves the signed copy from a download link, with the same hash as the stored copy", async () => {
    const res = await downloadRequest(fx.certificateId, fx.downloadUrl);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toContain("attachment");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(sha(bytes)).toBe(fx.signedSha);
    expect(fx.status).toBe("COMPLETED");
  });
});
