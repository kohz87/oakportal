import "./load-test-env";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { POST as consentPost } from "@/app/(public)/s/[token]/consent/route";
import { POST as declinePost } from "@/app/(public)/s/[token]/decline/route";
import { POST as keepalivePost } from "@/app/(public)/s/[token]/keepalive/route";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The public signing routes (decline, consent, keepalive): each refuses a link that does not resolve, and the
// happy path changes the envelope or the recipient. Plain Request to Response calls, as the page posts them.
type Route = (request: Request, context: { params: Promise<{ token: string }> }) => Promise<Response>;

const ORIGIN = "https://sign.kopi.example";
const GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = ORIGIN;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  delete process.env.APP_PUBLIC_URL;
});

async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  return doc.save();
}

const tokenFrom = (url: string) => decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));

// A sent envelope with one signer (Mei Ling Tan, made up); returns her link token.
async function sentEnvelope(label: string) {
  const staff = await makeVaultUser(label, GRANTS);
  workspaces.push(staff.workspaceId);
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await pdf() } },
    visibility: "EVERYONE",
  });
  const { recipients } = await setEnvelopeRecipients(staff.ctx, {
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
  return { staff, envelopeId, meiId: recipients[0]!.id, token: tokenFrom(sent.links[0]!.url) };
}

// A form post to a signing route, the way the signing page sends it (urlencoded, Content-Length set).
function postForm(route: Route, token: string, path: string, fields: Record<string, string>, headers: Record<string, string> = {}) {
  const body = new URLSearchParams(fields).toString();
  const base = {
    "content-type": "application/x-www-form-urlencoded",
    "content-length": String(new TextEncoder().encode(body).byteLength),
  };
  const request = new Request(ORIGIN + "/s/" + encodeURIComponent(token) + path, {
    method: "POST",
    headers: { ...base, ...headers },
    body,
  });
  return route(request, { params: Promise.resolve({ token }) });
}

describe("POST /s/[token]/decline", () => {
  it("refuses an unknown link and an oversize body, then declines with a reason", async () => {
    const t = await sentEnvelope("sign-route-decline");

    const unknown = await postForm(declinePost, "not-a-real-link", "/decline", { reason: "No" });
    expect(unknown.status).toBe(303);
    expect(unknown.headers.get("location")).toContain("msg=conflict");

    const oversize = await postForm(declinePost, t.token, "/decline", { reason: "No" }, { "content-length": "200000" });
    expect(oversize.status).toBe(413);
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: t.envelopeId } })).status).not.toBe("DECLINED");

    const res = await postForm(declinePost, t.token, "/decline", { reason: "The price is wrong" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("msg=declined");
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: t.envelopeId } })).status).toBe("DECLINED");
  });
});

describe("POST /s/[token]/consent", () => {
  it("refuses an unknown link, records consent once, then refuses a repeat", async () => {
    const t = await sentEnvelope("sign-route-consent");

    const unknown = await postForm(consentPost, "not-a-real-link", "/consent", {});
    expect(unknown.status).toBe(303);
    expect(unknown.headers.get("location")).toContain("msg=conflict");

    const first = await postForm(consentPost, t.token, "/consent", {});
    expect(first.headers.get("location")).toContain("msg=consented");
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.meiId } })).consentedAt).not.toBeNull();

    const repeat = await postForm(consentPost, t.token, "/consent", {});
    expect(repeat.headers.get("location")).toContain("msg=conflict");
  });
});

describe("POST /s/[token]/keepalive", () => {
  it("answers 204 with no cookie for an unknown link, and 204 with no body for a live one", async () => {
    const t = await sentEnvelope("sign-route-keepalive");

    const unknown = await postForm(keepalivePost, "not-a-real-link", "/keepalive", {});
    expect(unknown.status).toBe(204);
    expect(unknown.headers.get("set-cookie")).toBeNull();

    const live = await postForm(keepalivePost, t.token, "/keepalive", {});
    expect(live.status).toBe(204);
    expect(await live.text()).toBe("");
  });
});
