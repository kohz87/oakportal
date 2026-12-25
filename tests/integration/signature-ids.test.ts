import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { readStoredFile } from "@/lib/storage/read-file";
import { generateSignatureId } from "@/server/esigning/generate-signature-id";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { isSignatureId } from "@/server/esigning/public/is-signature-id";
import { loadCertificateView } from "@/server/esigning/public/load-certificate-view";
import { certificateCtx } from "@/server/esigning/public/public-ctx-for-certificate";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveCertificateById } from "@/server/esigning/public/resolve-certificate-by-id";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { appliedBoxes } from "./helpers/applied-boxes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { sessionVersionOf } from "./helpers/session-version-of";

vi.mock("@/server/esigning/generate-signature-id", async (original) => {
  const real = await original<typeof import("@/server/esigning/generate-signature-id")>();
  return { generateSignatureId: vi.fn(real.generateSignatureId) };
});

const workspaces: string[] = [];
// A 50x10 bar of ink, so it is not a blank signature.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";

async function sent(label: string) {
  const made = await sentSigningEnvelope(label, { requiresAccessCode: false, secondSigner: true });
  workspaces.push(made.staff.workspaceId);
  return made;
}

async function sign(token: string) {
  const link = (await resolveSigningToken(token))!;
  const ctx = publicSigningCtx(link.workspaceId, "ZZ UX TEST", link.recipientId);
  const who = { envelopeId: link.envelopeId, recipientId: link.recipientId, ip: "203.0.113.7", userAgent: "vitest", now: new Date() };
  await recordConsent(ctx, { ...who, sessionVersion: await sessionVersionOf(link.recipientId) });
  await submitSignature(ctx, { ...who, signatureDataUrl: PNG, inputs: await appliedBoxes(link.recipientId), accessVerified: false });
  return link.recipientId;
}

const idOf = async (id: string) => (await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id } })).signatureId;

async function textOf(ctx: Parameters<typeof readStoredFile>[0], envelopeId: string, kind: "SIGNED_DOCUMENT" | "CERTIFICATE") {
  const file = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind } });
  const { bytes } = await readStoredFile(ctx, file.storedFileId);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n += 1) pages.push((await (await doc.getPage(n)).getTextContent()).items.map((item) => ("str" in item ? item.str : "")).join(" "));
  return pages.join(" ").replace(/[\u2066-\u2069]/g, "");
}

describe("the ID of a signature", () => {
  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  });
  beforeEach(() => vi.mocked(generateSignatureId).mockClear());
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  it("is made when that person signs, stays, and is the same on the page, the certificate, the staff page and the check page", async () => {
    const t = await sent("sig-id");
    const first = await sign(t.token);
    const early = await idOf(first);
    expect(isSignatureId(early!)).toBe(true);
    // Nobody finds a certificate by it before the envelope is complete.
    const at = (await resolveCertificateById(early!))!;
    await expect(loadCertificateView(certificateCtx(at.workspaceId, at.envelopeId))).rejects.toThrow("No certificate found.");
    await expect(sign(t.token)).rejects.toThrow();
    const second = await sign(t.otherToken!);
    const ids = [await idOf(first), await idOf(second)];
    expect(ids[0]).toBe(early);
    expect(new Set(ids).size).toBe(2);

    const page = await textOf(t.staff.ctx, t.envelopeId, "SIGNED_DOCUMENT");
    const certificate = await textOf(t.staff.ctx, t.envelopeId, "CERTIFICATE");
    const { recipients } = await getEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    for (const [n, id] of [first, second].entries()) {
      expect(page.split(ids[n]!)).toHaveLength(2);
      expect(certificate.split(ids[n]!)).toHaveLength(2);
      expect(recipients.find((one) => one.id === id)!.signatureId).toBe(ids[n]);
      const found = await resolveCertificateById(ids[n]!);
      expect(found).toEqual({ workspaceId: t.staff.workspaceId, envelopeId: t.envelopeId });
    }
    const view = await loadCertificateView(certificateCtx(t.staff.workspaceId, t.envelopeId));
    expect(view.signers.map((one) => one.signatureId).sort()).toEqual([...ids].sort());
  }, 120_000);

  it("an envelope half signed when the update comes in is finished: the earlier signature has no ID anywhere, the later one has", async () => {
    const t = await sent("sig-id-half");
    const first = await sign(t.token);
    const early = await idOf(first);
    // As the version before left it.
    await db.esigningEnvelopeRecipient.update({ where: { id: first }, data: { signatureId: null } });
    const second = await sign(t.otherToken!);
    expect(await idOf(first)).toBeNull();
    for (const kind of ["SIGNED_DOCUMENT", "CERTIFICATE"] as const) {
      const text = await textOf(t.staff.ctx, t.envelopeId, kind);
      expect(text).not.toContain(early!);
      expect(text.split("SIG-")).toHaveLength(2);
      expect(text).toContain((await idOf(second))!);
    }
    const view = await loadCertificateView(certificateCtx(t.staff.workspaceId, t.envelopeId));
    expect(view.signers.filter((one) => one.signatureId === null)).toHaveLength(1);
  }, 120_000);

  it("two signatures never share one: the database refuses it, and signing takes another", async () => {
    const t = await sent("sig-id-clash");
    const first = await sign(t.token);
    const taken = (await idOf(first))!;
    vi.mocked(generateSignatureId).mockReturnValueOnce(taken);
    const second = await sign(t.otherToken!);
    expect(await idOf(first)).toBe(taken);
    expect(await idOf(second)).not.toBe(taken);
    expect(vi.mocked(generateSignatureId)).toHaveBeenCalledTimes(3);
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: t.envelopeId } })).status).toBe("COMPLETED");
  }, 120_000);
});
