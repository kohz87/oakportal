import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { GET as documentFileGet } from "@/app/(public)/s/[token]/documents/[docId]/file/route";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { makeAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { accessCookieName } from "@/app/(public)/s/[token]/_lib/access-cookie-name";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { getSigningDocument } from "./helpers/get-signing-document";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";
import { sessionVersionOf } from "./helpers/session-version-of";

// GET /s/[token]/documents/[docId]/file: the signer's own document, shown inline only while it is their turn after
// the one-time code (when the link uses one) and consent. Every other request answers 404 with no body.
const workspaces: string[] = [];
const authKeys: string[] = [];
const ip = "203.0.113.7";
const userAgent = "vitest";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: authKeys } } });
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  delete process.env.APP_PUBLIC_URL;
});

// Records the signer's consent the way the consent step does, with the code state given.
async function consent(t: { staff: { workspaceId: string }; recipientId: string; envelopeId: string }, accessVerified: boolean) {
  await recordConsent(publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId), {
    recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId),
    envelopeId: t.envelopeId,
    accessVerified,
    ip,
    userAgent,
    now: new Date(),
  });
}

describe("GET /s/[token]/documents/[docId]/file", () => {
  it("answers 404 for an unknown link, an unknown document, and a token past its GET allowance", async () => {
    const t = await sentSigningEnvelope("signer-file-refuse", { requiresAccessCode: false });
    workspaces.push(t.staff.workspaceId);
    await consent(t, false);

    const unknown = await getSigningDocument(documentFileGet, "not-a-real-link", t.documentId);
    expect(unknown.status).toBe(404);
    expect(await unknown.text()).toBe("");

    const noSuchDoc = await getSigningDocument(documentFileGet, t.token, "not-a-document");
    expect(noSuchDoc.status).toBe(404);

    const okBefore = await getSigningDocument(documentFileGet, t.token, t.documentId);
    expect(okBefore.status).toBe(200);

    const key = "esign:get:" + hashAccessToken(t.token);
    authKeys.push(key);
    await db.authAttempt.createMany({ data: Array.from({ length: 300 }, () => ({ key })) });
    const limited = await getSigningDocument(documentFileGet, t.token, t.documentId);
    expect(limited.status).toBe(404);
  });

  it("answers 404 before the signer has consented, and serves the PDF inline once they have", async () => {
    const t = await sentSigningEnvelope("signer-file-ok", { requiresAccessCode: false });
    workspaces.push(t.staff.workspaceId);

    const early = await getSigningDocument(documentFileGet, t.token, t.documentId);
    expect(early.status).toBe(404);

    await consent(t, false);
    const res = await getSigningDocument(documentFileGet, t.token, t.documentId);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe("inline");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(Number(res.headers.get("content-length"))).toBe(bytes.byteLength);
  });

  it("answers 404 for a code-protected link without the cookie or with a forged one, and serves it with the cookie", async () => {
    const t = await sentSigningEnvelope("signer-file-code", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } });
    const name = accessCookieName(t.recipientId);
    await consent(t, true);

    const noCookie = await getSigningDocument(documentFileGet, t.token, t.documentId);
    expect(noCookie.status).toBe(404);

    const forged = await getSigningDocument(documentFileGet, t.token, t.documentId, name + "=1.forged");
    expect(forged.status).toBe(404);

    const value = makeAccessSessionValue(getEncryptionKey(), t.recipientId, row.sessionVersion, Date.now());
    const ok = await getSigningDocument(documentFileGet, t.token, t.documentId, name + "=" + value);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("application/pdf");
  });
});
