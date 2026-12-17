import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { POST as codePost } from "@/app/(public)/s/[token]/code/route";
import { POST as verifyCodePost } from "@/app/(public)/s/[token]/verify-code/route";
import { hashAccessCode } from "@/server/esigning/public/hash-access-code";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { postSigningForm } from "./helpers/post-signing-form";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";

// The one-time code routes of a signing link. Both refuse an unknown link, a link that does not use a code, and
// a rate-limited token. The code is sent by mail; only its salted hash is stored, so the tests set a known hash.
const workspaces: string[] = [];
const authKeys: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: authKeys } } });
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  delete process.env.APP_PUBLIC_URL;
});

// Sets a known code on the recipient, as if the code had just been mailed.
async function setKnownCode(recipientId: string, expiresInMs = 600_000) {
  await db.esigningEnvelopeRecipient.update({
    where: { id: recipientId },
    data: {
      accessCodeHash: hashAccessCode("123456", recipientId),
      accessCodeExpiresAt: new Date(Date.now() + expiresInMs),
      accessCodeAttempts: 0,
    },
  });
}

const notice = (res: Response) => new URL(res.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.get("msg");

describe("POST /s/[token]/code", () => {
  it("refuses an unknown link and a link that does not use a code, and sends no mail for either", async () => {
    const t = await sentSigningEnvelope("code-route-refuse", { requiresAccessCode: false });
    workspaces.push(t.staff.workspaceId);
    const mailBefore = await db.outboxEmail.count({ where: { workspaceId: t.staff.workspaceId } });

    const unknown = await postSigningForm(codePost, "not-a-real-link", "/code", {});
    expect(unknown.status).toBe(303);
    expect(notice(unknown)).toBe("conflict");

    const noCode = await postSigningForm(codePost, t.token, "/code", {});
    expect(notice(noCode)).toBe("conflict");
    expect(await db.outboxEmail.count({ where: { workspaceId: t.staff.workspaceId } })).toBe(mailBefore);
  });

  it("answers rate when the token has used up its post allowance, before any code is sent", async () => {
    const t = await sentSigningEnvelope("code-route-rate", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    const key = "esign:post:" + hashAccessToken(t.token);
    authKeys.push(key);
    await db.authAttempt.createMany({ data: Array.from({ length: 120 }, () => ({ key })) });

    const res = await postSigningForm(codePost, t.token, "/code", {});
    expect(notice(res)).toBe("rate");
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).accessCodeHash).toBeNull();
  });

  it("mails a fresh code to the signer and stores only its hash", async () => {
    const t = await sentSigningEnvelope("code-route-send", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    const mailBefore = await db.outboxEmail.count({
      where: { workspaceId: t.staff.workspaceId, to: { has: "mei.ling@kopi.example" } },
    });

    const res = await postSigningForm(codePost, t.token, "/code", {});
    expect(notice(res)).toBe("code-sent");
    expect(await db.outboxEmail.count({ where: { workspaceId: t.staff.workspaceId, to: { has: "mei.ling@kopi.example" } } })).toBe(
      mailBefore + 1,
    );
    // The mail goes out in the e-signing frame, not as bare text.
    const sent = await db.outboxEmail.findFirstOrThrow({
      where: { workspaceId: t.staff.workspaceId, subject: "Your signing code" },
      orderBy: { createdAt: "desc" },
      select: { htmlBody: true },
    });
    expect(sent.htmlBody).toContain(">Your signing code</h1>");
    const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } });
    expect(row.accessCodeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.accessCodeHash).not.toBe("123456");
  });
});

describe("POST /s/[token]/verify-code", () => {
  it("refuses an unknown link, a body with no Content-Length, and a body over the small-form limit", async () => {
    const t = await sentSigningEnvelope("verify-code-refuse", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    await setKnownCode(t.recipientId);

    const unknown = await postSigningForm(verifyCodePost, "not-a-real-link", "/verify-code", { code: "123456" });
    expect(notice(unknown)).toBe("conflict");

    const noLength = new Request(SIGNING_ORIGIN + "/s/" + encodeURIComponent(t.token) + "/verify-code", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "code=123456",
    });
    const noLengthRes = await verifyCodePost(noLength, { params: Promise.resolve({ token: t.token, docId: "" }) });
    expect(noLengthRes.status).toBe(411);

    const oversize = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "123456" }, { "content-length": "200000" });
    expect(oversize.status).toBe(413);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).accessCodeAttempts).toBe(0);
  });

  it("answers code-wrong for a wrong code and counts the try", async () => {
    const t = await sentSigningEnvelope("verify-code-wrong", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    await setKnownCode(t.recipientId);

    const res = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "000000" });
    expect(notice(res)).toBe("code-wrong");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).accessCodeAttempts).toBe(1);
  });

  it("locks after five wrong tries, and then refuses even the right code", async () => {
    const t = await sentSigningEnvelope("verify-code-lock", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    await setKnownCode(t.recipientId);

    const notices: (string | null)[] = [];
    for (let i = 0; i < 5; i++) notices.push(notice(await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "000000" })));
    expect(notices).toEqual(["code-wrong", "code-wrong", "code-wrong", "code-wrong", "code-locked"]);

    const right = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "123456" });
    expect(notice(right)).toBe("code-locked");
    expect(right.headers.get("set-cookie")).toBeNull();
  });

  it("answers code-expired when the code is past its time", async () => {
    const t = await sentSigningEnvelope("verify-code-expired", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    await setKnownCode(t.recipientId, -1000);

    const res = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "123456" });
    expect(notice(res)).toBe("code-expired");
  });

  it("accepts the right code: sets the per-recipient cookie for this link path, and uses the code up", async () => {
    const t = await sentSigningEnvelope("verify-code-ok", { requiresAccessCode: true });
    workspaces.push(t.staff.workspaceId);
    await setKnownCode(t.recipientId);

    const res = await postSigningForm(verifyCodePost, t.token, "/verify-code", { code: "123456" });
    expect(res.status).toBe(303);
    expect(notice(res)).toBe("code-ok");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie.startsWith("oak_sign_" + t.recipientId + "=")).toBe(true);
    expect(cookie).toContain("Path=/s/" + encodeURIComponent(t.token));
    expect(cookie).toContain("HttpOnly");

    const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } });
    expect(row.accessCodeHash).toBeNull();
  });
});
