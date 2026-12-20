import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { loadLinkContext } from "@/app/(public)/s/[token]/_lib/load-link-context";
import { loadStaffSigning } from "@/app/(public)/s/[token]/_lib/load-staff-signing";
import { db } from "@/lib/db/client";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { buildCertificateInput } from "@/server/esigning/public/build-certificate-input";
import { loadCompletionBundle } from "@/server/esigning/public/load-completion-bundle";
import { loadDraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { saveDraftAnswers } from "@/server/esigning/public/save-draft-answers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { noticeOf } from "./helpers/notice-of";
import { openSignSession } from "./helpers/open-sign-session";
import { pressSigning } from "./helpers/press-signing";
import { selfSignEnvelope, type SelfSignTest } from "./helpers/self-sign-envelope";
import { SIGN_NOW_ORIGIN } from "./helpers/sign-now-origin";
import { strokePng } from "./helpers/stroke-png";

// Signing with the saved pictures after the hand-off: only this signer's signature and initials boxes, text and tick boxes
// left for them, and what is recorded. Made-up people only; no link, token or cookie value is printed.

const mail = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return { ...real, sendMail: (...args: unknown[]) => mail.send(...args) };
});

const workspaces: string[] = [];
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-auto-sign-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
beforeEach(() => {
  vi.stubEnv("MAIL_MODE", "smtp");
  vi.stubEnv("APP_PUBLIC_URL", SIGN_NOW_ORIGIN);
  mail.send.mockReset();
  mail.send.mockResolvedValue({ id: "outbox-1", mode: "outbox" });
});
afterAll(async () => {
  vi.unstubAllEnvs();
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

const make = (options: Omit<Parameters<typeof selfSignEnvelope>[0], "workspaces"> = {}) => selfSignEnvelope({ ...options, workspaces });
const eventsOf = (t: SelfSignTest) => db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId, recipientId: t.recipientId } });
const metadataOf = async (t: SelfSignTest, action: string) => (await eventsOf(t)).find((event) => event.action === action)?.metadata;
const statusOf = async (id: string) => (await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id } })).status;
const certificateOf = async (t: SelfSignTest) => buildCertificateInput(await loadCompletionBundle(t.staff.ctx, t.envelopeId), [], new Date());
const draftOf = (t: SelfSignTest) => loadDraftAnswers(t.staff.ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });

describe("one press with the saved signature", () => {
  it("signs, completes, and records consent, IP, browser, time and how the signer got in", async () => {
    const t = await make();
    const browser = await openSignSession(t, "auto");
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("signed");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: t.envelopeId } })).status).toBe("COMPLETED");
    const row = await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.recipientId } });
    expect(row.consentedAt !== null && row.signedAt !== null).toBe(true);
    expect(await metadataOf(t, "CONSENTED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId });
    expect(await metadataOf(t, "SIGNED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId, savedSignature: true });
    const certificate = await certificateOf(t);
    expect(certificate.signers[0]!.accessLabel).toBe("Signed in to Oakportal");
    expect(certificate.signers[0]!.signatureNote).toBe("Signature: applied from saved signature");
    const labels = certificate.events.map((event) => event.label);
    expect(labels).toContain("Opened from Oakportal");
    expect(labels).toContain("Signed with saved signature");
    const view = await getEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    expect(view.events.find((event) => event.action === "SIGNED")).toMatchObject({ portal: true, savedSignature: true });
  });

  it("fills only this signer's boxes, never another's", async () => {
    const t = await make({ other: "after", parallel: true });
    expect(noticeOf(await pressSigning(await openSignSession(t, "auto"), "auto-sign"))).toBe("signed");
    expect(await statusOf(t.recipientId)).toBe("SIGNED");
    expect(await statusOf(t.otherRecipientId)).not.toBe("SIGNED");
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: t.otherRecipientId } })).toBe(0);
  });

  it("fills initials too when initials are saved", async () => {
    const t = await make({ extra: ["INITIALS"], saved: "both" });
    expect(noticeOf(await pressSigning(await openSignSession(t, "auto"), "auto-sign"))).toBe("signed");
    expect(await metadataOf(t, "SIGNED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId, savedSignature: true, savedInitials: true });
  });

  it("leaves initials for the signer to draw when none are saved", async () => {
    const t = await make({ extra: ["INITIALS"] });
    expect(noticeOf(await pressSigning(await openSignSession(t, "auto"), "auto-sign"))).toBe("saved-applied");
    const draft = await draftOf(t);
    expect(draft.fields[t.idsOf("SIGNATURE")[0]!]).toBe("on");
    expect(draft.initials).toBe("");
    expect(await statusOf(t.recipientId)).not.toBe("SIGNED");
  });

  it("leaves required text and tick boxes, then keeps the saved-signature mark when they finish on the page", async () => {
    const t = await make({ extra: ["TEXT", "CHECKBOX"] });
    const browser = await openSignSession(t, "auto");
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("saved-applied");
    expect(await statusOf(t.recipientId)).not.toBe("SIGNED");
    const draft = await draftOf(t);
    const [textId] = t.idsOf("TEXT");
    const [tickId] = t.idsOf("CHECKBOX");
    expect(draft.fields[textId!] ?? "").toBe("");
    expect(draft.fields[tickId!] ?? "").not.toBe("on");
    // The page posts back exactly the picture the saved progress gave it.
    const form = {
      signature: draft.signature,
      ["field-" + t.idsOf("SIGNATURE")[0]]: "on",
      ["field-" + textId]: "ZZ UX TEST ref",
      ["field-" + tickId]: "on",
    };
    expect(noticeOf(await pressSigning(browser, "sign", form))).toBe("signed");
    expect(await metadataOf(t, "SIGNED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId, savedSignature: true });
  });

  it("signs at once when the required boxes and initials were already filled in saved progress", async () => {
    const t = await make({ extra: ["TEXT", "CHECKBOX", "INITIALS"] });
    const browser = await openSignSession(t, "auto");
    await pressSigning(browser, "consent");
    const [textId] = t.idsOf("TEXT");
    const [tickId] = t.idsOf("CHECKBOX");
    const [initialsId] = t.idsOf("INITIALS");
    await saveDraftAnswers(t.staff.ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, revision: 1,
      fields: { [textId!]: "ZZ UX TEST ref", [tickId!]: "on", [initialsId!]: "on" }, signature: undefined, initials: strokePng(90), now: new Date(),
    });
    const screen = await loadStaffSigning((await loadLinkContext(browser.token, browser.cookie))!, true);
    expect(screen.auto).toMatchObject({ requiredLeft: 0, initialsCount: 1, initialsDrawn: true });
    expect(Boolean(screen.auto?.initials)).toBe(true);
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("signed");
    // The initials were drawn, not saved, so they are not marked as saved ones.
    expect(await metadataOf(t, "SIGNED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId, savedSignature: true });
  });

  it("names the box when a saved answer is refused", async () => {
    const t = await make({ extra: ["TEXT"] });
    const browser = await openSignSession(t, "auto");
    await pressSigning(browser, "consent");
    const [textId] = t.idsOf("TEXT");
    // A box a few letters wide, so the saved answer cannot be fitted into it.
    await db.esigningDocumentFieldDefinition.update({ where: { id: textId! }, data: { widthPercent: 0.05, heightPercent: 0.02 } });
    await saveDraftAnswers(t.staff.ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, revision: 1, fields: { [textId!]: "ZZ UX TEST ".repeat(40) }, signature: undefined, initials: undefined, now: new Date(),
    });
    const res = await pressSigning(browser, "auto-sign");
    expect(noticeOf(res)).toBe("check");
    const named = new URLSearchParams((res.headers.get("location") ?? "").split("?")[1] ?? "").getAll("f");
    expect(named).toEqual([textId + ".fit"]);
    expect(await statusOf(t.recipientId)).not.toBe("SIGNED");
  });

  it("finishes with an optional box left alone and keeps a saved answer", async () => {
    const t = await make({ extra: ["OPTIONAL_TEXT"] });
    const browser = await openSignSession(t, "auto");
    await pressSigning(browser, "consent");
    const [textId] = t.idsOf("TEXT");
    await saveDraftAnswers(t.staff.ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, revision: 1, fields: { [textId!]: "ZZ UX TEST note" }, signature: undefined, initials: undefined, now: new Date(),
    });
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("signed");
    const value = await db.esigningDocumentFieldValue.findFirstOrThrow({ where: { recipientId: t.recipientId, fieldDefinitionId: textId! } });
    expect(value.value).toBe("ZZ UX TEST note");
  });
});

describe("never without the person's own session and press", () => {
  const nothingSigned = async (t: SelfSignTest) => {
    expect(await statusOf(t.recipientId)).not.toBe("SIGNED");
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: t.recipientId } })).toBe(0);
  };

  it("does nothing on opening the hand-off", async () => {
    const t = await make();
    await openSignSession(t, "auto");
    await nothingSigned(t);
  });

  it("refuses without the cookie, with a hand-mode session, or after the link changed", async () => {
    const t = await make();
    const auto = await openSignSession(t, "auto");
    expect(noticeOf(await pressSigning({ token: auto.token, cookie: "" }, "auto-sign"))).toBe("conflict");
    await db.esigningEnvelopeRecipient.update({ where: { id: t.recipientId }, data: { sessionVersion: { increment: 1 } } });
    expect(noticeOf(await pressSigning(auto, "auto-sign"))).toBe("conflict");
    expect(noticeOf(await pressSigning(await openSignSession(t, "hand"), "auto-sign"))).toBe("conflict");
    await nothingSigned(t);
  });

  it("refuses once it is no longer the signer's turn or the envelope has closed", async () => {
    const t = await make();
    const browser = await openSignSession(t, "auto");
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "VOIDED" } });
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("conflict");
    await nothingSigned(t);
  });
});

describe("saved pictures on the page", () => {
  it("are offered only to the hand-off session", async () => {
    const t = await make({ saved: "both", extra: ["INITIALS"] });
    const { token, cookie } = await openSignSession(t, "auto");
    const staff = await loadStaffSigning((await loadLinkContext(token, cookie))!, true);
    expect(Boolean(staff.saved.signature && staff.saved.initials)).toBe(true);
    expect(staff.auto).toMatchObject({ signatureCount: 1, initialsCount: 1, requiredLeft: 0 });
    const outsider = await loadStaffSigning((await loadLinkContext(token, null))!, true);
    expect(outsider).toEqual({ saved: {}, auto: null });
  });

  it("mark nothing when the signer draws a different picture", async () => {
    const t = await make();
    const browser = await openSignSession(t);
    await pressSigning(browser, "consent");
    const form = { signature: strokePng(100), ["field-" + t.idsOf("SIGNATURE")[0]]: "on" };
    expect(noticeOf(await pressSigning(browser, "sign", form))).toBe("signed");
    expect(await metadataOf(t, "CONSENTED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId });
    expect(await metadataOf(t, "SIGNED")).toEqual({ access: "oakportal", portalUserId: t.staff.userId });
    expect((await certificateOf(t)).signers[0]!.signatureNote).toBeNull();
  });

  it("leave a signature by the ordinary link as it was: no mark, and the certificate says Secure link", async () => {
    const t = await make();
    const { token } = await openSignSession(t);
    const plain = { token, cookie: "" };
    await pressSigning(plain, "consent");
    const form = { signature: strokePng(), ["field-" + t.idsOf("SIGNATURE")[0]]: "on" };
    expect(noticeOf(await pressSigning(plain, "sign", form))).toBe("signed");
    expect(await metadataOf(t, "SIGNED")).toBeNull();
    const signer = (await certificateOf(t)).signers[0]!;
    expect(signer.accessLabel).toBe("Secure link");
    expect(signer.signatureNote).toBeNull();
  });
});
