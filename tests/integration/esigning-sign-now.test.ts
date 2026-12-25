import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { loadLinkContext } from "@/app/(public)/s/[token]/_lib/load-link-context";
import { refreshedAccessHeaders } from "@/app/(public)/s/[token]/_lib/refreshed-access-headers";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { loadSelfSign } from "@/server/esigning/load-self-sign";
import { mintRecipientToken } from "@/server/esigning/mint-recipient-token";
import { startSignNow } from "@/server/esigning/start-sign-now";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { handoffMac } from "@/server/esigning/public/handoff-mac";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { enterHandoff } from "./helpers/enter-handoff";
import { handoffUrl } from "./helpers/handoff-url";
import { noticeOf } from "./helpers/notice-of";
import { openSignSession } from "./helpers/open-sign-session";
import { pressSigning } from "./helpers/press-signing";
import { selfSignEnvelope, type SelfSignTest } from "./helpers/self-sign-envelope";
import { SIGN_NOW_ORIGIN } from "./helpers/sign-now-origin";
import { tokenOf } from "./helpers/token-of";
import { sessionVersionOf } from "./helpers/session-version-of";

// The sign-now hand-off from Oakportal: who may start it, what the public site accepts, and that nobody else's access rules
// change. No assertion prints a link, token or cookie: they are checked as booleans, statuses and notice codes.

const mail = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return { ...real, sendMail: (...args: unknown[]) => mail.send(...args) };
});

const workspaces: string[] = [];
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-sign-now-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
beforeEach(() => {
  vi.stubEnv("MAIL_MODE", "smtp");
  vi.stubEnv("APP_PUBLIC_URL", SIGN_NOW_ORIGIN);
  mail.send.mockReset();
  mail.send.mockResolvedValue({ id: "outbox-1", mode: "outbox" });
});
afterEach(() => {
  vi.unstubAllEnvs();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

const make = (options: Parameters<typeof selfSignEnvelope>[0] extends infer O ? Omit<O & object, "workspaces"> : never = {}) =>
  selfSignEnvelope({ ...options, workspaces });

// Refused means: back to the link with a notice and no cookie. A voided envelope's link no longer resolves ("conflict").
async function refused(url: string): Promise<boolean> {
  const res = await enterHandoff(url);
  return ["handoff", "conflict"].includes(noticeOf(res) ?? "") && res.headers.get("set-cookie") === null;
}
const cannotStart = (t: SelfSignTest) =>
  expect(startSignNow(t.staff.ctx, { envelopeId: t.envelopeId, mode: "hand" })).rejects.toBeInstanceOf(ConflictError);

describe("who may start a sign-now hand-off", () => {
  it("opens the signer's own page once, records it, and sends no mail", async () => {
    const t = await make();
    mail.send.mockClear();
    const res = await enterHandoff(await handoffUrl(t));
    expect(res.status).toBe(303);
    expect(noticeOf(res)).toBeNull();
    expect(res.headers.get("set-cookie") !== null).toBe(true);
    const viewed = await db.esigningEnvelopeEvent.findFirst({ where: { envelopeId: t.envelopeId, action: "VIEWED" } });
    expect(viewed?.metadata).toEqual({ access: "oakportal", portalUserId: t.staff.userId });
    // The staff view of the envelope carries the id on to the audit trail.
    const shown = await getEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    expect(shown.events.find((event) => event.action === "VIEWED")?.portalUserId).toBe(t.staff.userId);
    const actions = await db.auditLog.findMany({ where: { workspaceId: t.staff.workspaceId, action: { startsWith: "ESIGNING_SIGN_NOW" } } });
    expect(actions.map((row) => row.action).sort()).toEqual(["ESIGNING_SIGN_NOW_OPENED", "ESIGNING_SIGN_NOW_STARTED"]);
    expect(mail.send).not.toHaveBeenCalled();
  });

  it("matches the account email without regard to case", async () => {
    const t = await make();
    await db.esigningEnvelopeRecipient.update({ where: { id: t.recipientId }, data: { email: t.email.toUpperCase() } });
    expect((await loadSelfSign(t.staff.ctx, { envelopeId: t.envelopeId }))?.recipientId).toBe(t.recipientId);
    expect(noticeOf(await enterHandoff(await handoffUrl(t)))).toBeNull();
  });

  it("is not for another member, an agent, or someone without e-signing read", async () => {
    const t = await make();
    const role = await makeRole(t.staff.workspaceId, [["esigning", "READ"]]);
    const colleague = await makeUser({ name: "ZZ UX TEST Kai" });
    await makeMembership(colleague.id, t.staff.workspaceId, role.id);
    const ctx = personCtx(colleague.id, t.staff.workspaceId, role.id);
    await expect(startSignNow(ctx, { envelopeId: t.envelopeId, mode: "hand" })).rejects.toBeInstanceOf(ConflictError);
    expect(await loadSelfSign({ ...t.staff.ctx, actor: "agent" }, { envelopeId: t.envelopeId })).toBeNull();
    const noRead = await makeRole(t.staff.workspaceId, []);
    await db.membership.updateMany({ where: { userId: t.staff.userId }, data: { roleId: noRead.id } });
    await expect(loadSelfSign({ ...t.staff.ctx, roleId: noRead.id }, { envelopeId: t.envelopeId })).rejects.toBeInstanceOf(PermissionError);
  });

  it("waits for the signer's turn", async () => {
    const t = await make({ other: "first" });
    expect(await loadSelfSign(t.staff.ctx, { envelopeId: t.envelopeId })).toBeNull();
    await cannotStart(t);
  });

  it("is refused by the public site too while it is someone else's turn", async () => {
    const t = await make({ other: "first" });
    // A waiting signer has no link yet. Give the row one, so the refusal tested is the turn and not the missing link.
    const minted = mintRecipientToken();
    const before = await db.esigningEnvelopeRecipient.update({
      where: { id: t.recipientId },
      data: { accessTokenHash: minted.hash, accessTokenEncrypted: minted.encrypted },
    });
    // A well-signed, unexpired hand-off that the staff side would never make.
    const expiresAtSec = Math.floor(Date.now() / 1000) + 60;
    const mac = handoffMac(getEncryptionKey(), { recipientId: t.recipientId, userId: t.staff.userId, sessionVersion: before.sessionVersion, mode: "hand", expiresAtSec });
    const url = new URL(SIGN_NOW_ORIGIN + "/s/" + encodeURIComponent(minted.token) + "/enter");
    url.search = new URLSearchParams({ u: t.staff.userId, x: String(expiresAtSec), m: "hand", s: mac }).toString();
    const res = await enterHandoff(url.toString());
    expect(noticeOf(res)).toBe("handoff");
    expect(res.headers.get("set-cookie")).toBeNull();
    const after = await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.recipientId } });
    expect(after.sessionVersion).toBe(before.sessionVersion);
  });

  it("refuses auto mode when no signature is saved, and still offers signing by hand", async () => {
    const t = await make({ saved: "none" });
    await expect(startSignNow(t.staff.ctx, { envelopeId: t.envelopeId, mode: "auto" })).rejects.toBeInstanceOf(ConflictError);
    expect(noticeOf(await enterHandoff(await handoffUrl(t)))).toBeNull();
  });
});

describe("what the public site accepts", () => {
  it("refuses a forged or altered hand-off", async () => {
    const t = await make();
    const url = await handoffUrl(t);
    const changes: [string, string][] = [["s", "A".repeat(43)], ["m", "auto"], ["u", "zzSomeoneElse"], ["x", "9999999999"]];
    for (const [key, value] of changes) {
      const altered = new URL(url);
      altered.searchParams.set(key, value);
      expect(await refused(altered.toString()), key).toBe(true);
    }
    expect(noticeOf(await enterHandoff(url))).toBeNull();
  });

  it("refuses a second use", async () => {
    const t = await make();
    const url = await handoffUrl(t);
    expect(noticeOf(await enterHandoff(url))).toBeNull();
    expect(await refused(url)).toBe(true);
  });

  it("lets only one of two presses at once through", async () => {
    for (let round = 0; round < 3; round++) {
      const t = await make();
      const url = await handoffUrl(t);
      const both = await Promise.all([enterHandoff(url), enterHandoff(url), enterHandoff(url), enterHandoff(url)]);
      expect(both.filter((res) => res.headers.get("set-cookie") !== null).length).toBe(1);
    }
  });

  it("refuses an expired hand-off", async () => {
    const t = await make();
    const expiresAtSec = Math.floor(Date.now() / 1000) - 5;
    const row = await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.recipientId } });
    const mac = handoffMac(getEncryptionKey(), { recipientId: t.recipientId, userId: t.staff.userId, sessionVersion: row.sessionVersion, mode: "hand", expiresAtSec });
    const url = new URL(await handoffUrl(t));
    url.searchParams.set("x", String(expiresAtSec));
    url.searchParams.set("s", mac);
    expect(await refused(url.toString())).toBe(true);
  });

  it("refuses a hand-off opened on another signer's link", async () => {
    const t = await make({ other: "after", parallel: true });
    const mine = new URL(await handoffUrl(t));
    const theirRow = await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.otherRecipientId } });
    mine.pathname = "/s/" + encodeURIComponent(decryptText(theirRow.accessTokenEncrypted!)) + "/enter";
    expect(await refused(mine.toString())).toBe(true);
  });

  it("refuses once the account is suspended or no longer has the signer's email", async () => {
    const suspended = await make();
    const first = await handoffUrl(suspended);
    await db.membership.updateMany({ where: { userId: suspended.staff.userId }, data: { status: "SUSPENDED" } });
    expect(await refused(first)).toBe(true);
    const renamed = await make();
    const second = await handoffUrl(renamed);
    await db.user.update({ where: { id: renamed.staff.userId }, data: { email: "zz-ux-moved-" + renamed.staff.userId + "@example.test" } });
    expect(await refused(second)).toBe(true);
  });

  it.each(["voided", "declined", "expired", "completed", "signed"])("refuses when the envelope is %s", async (state) => {
    const t = await make({ other: "after", parallel: true });
    const url = await handoffUrl(t);
    if (state === "voided") await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    if (state === "declined") {
      await declineToSign(publicSigningCtx(t.staff.workspaceId, "Signer", t.otherRecipientId), {
        envelopeId: t.envelopeId, recipientId: t.otherRecipientId, sessionVersion: await sessionVersionOf(t.otherRecipientId), reason: "ZZ UX TEST no", accessVerified: true, ip: null, userAgent: null, now: new Date(),
      });
    }
    if (state === "expired") await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    if (state === "completed") await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "COMPLETED" } });
    if (state === "signed") await db.esigningEnvelopeRecipient.update({ where: { id: t.recipientId }, data: { status: "SIGNED", signedAt: new Date() } });
    expect(await refused(url)).toBe(true);
    await cannotStart(t);
  });
});

describe("the access-code rules", () => {
  it("still ask for the code without the hand-off, and never turn a staff sign-in into a code session", async () => {
    const t = await make({ requiresAccessCode: true });
    const { token, cookie } = await openSignSession(t);
    expect((await loadLinkContext(token, null))?.session.state).toBe("code");
    const link = (await loadLinkContext(token, cookie))!;
    expect(link.session.state).toBe("consent");
    const refreshed = refreshedAccessHeaders(token, link)["Set-Cookie"] ?? "";
    expect(refreshed.startsWith("oak_portal_")).toBe(true);
    expect(refreshed.includes("oak_sign_")).toBe(false);
    // The portal value offered under the code cookie's name opens nothing.
    const forged = "oak_sign_" + t.recipientId + "=" + cookie.split("=")[1];
    expect((await loadLinkContext(token, forged))?.session.state).toBe("code");
  });

  it("drop the hand-off session when the account is suspended or the link's version changes", async () => {
    const t = await make({ requiresAccessCode: true });
    const { token, cookie } = await openSignSession(t);
    await db.membership.updateMany({ where: { userId: t.staff.userId }, data: { status: "SUSPENDED" } });
    expect((await loadLinkContext(token, cookie))?.session.state).toBe("code");
    await db.membership.updateMany({ where: { userId: t.staff.userId }, data: { status: "ACTIVE" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: t.recipientId }, data: { sessionVersion: { increment: 1 } } });
    expect((await loadLinkContext(token, cookie))?.session.state).toBe("code");
    expect(tokenOf(SIGN_NOW_ORIGIN + "/s/" + token) === token).toBe(true);
    expect(noticeOf(await pressSigning({ token, cookie }, "consent"))).toBe("conflict");
  });
});
