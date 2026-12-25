import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadLinkContext } from "@/app/(public)/s/[token]/_lib/load-link-context";
import { loadStaffSigning } from "@/app/(public)/s/[token]/_lib/load-staff-signing";
import { db } from "@/lib/db/client";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { appliedBoxes } from "./helpers/applied-boxes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { noticeOf } from "./helpers/notice-of";
import { openSignSession } from "./helpers/open-sign-session";
import { pressSigning } from "./helpers/press-signing";
import { selfSignEnvelope, type SelfSignTest } from "./helpers/self-sign-envelope";
import { sessionVersionOf } from "./helpers/session-version-of";
import { SIGN_NOW_ORIGIN } from "./helpers/sign-now-origin";
import { strokePng } from "./helpers/stroke-png";

// One-press signing after somebody else filled in words or a tick: the staff signer sees the pages first. The date of signing alone does not count. Made-up people and answers only.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/mail/send-mail")>()), sendMail: async () => ({ id: "outbox-1", mode: "outbox" }) }));

const workspaces: string[] = [];
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-reads-first-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  vi.stubEnv("MAIL_MODE", "smtp");
  vi.stubEnv("APP_PUBLIC_URL", SIGN_NOW_ORIGIN);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

type Box = "TEXT" | "CHECKBOX" | "DATE_SIGNED";

// The other signer gets one more box on the same document.
async function giveOther(t: SelfSignTest, type: Box): Promise<string> {
  const beside = await db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { recipientId: t.otherRecipientId, type: "SIGNATURE" } });
  const { workspaceId, envelopeId, documentId, recipientId, pageNumber, xPercent, widthPercent, heightPercent } = beside;
  return (await db.esigningDocumentFieldDefinition.create({ data: { workspaceId, envelopeId, documentId, recipientId, pageNumber, xPercent, widthPercent, heightPercent, type, required: false, label: "ZZ UX TEST " + type, yPercent: 0.1, sortOrder: 80 } })).id;
}
async function otherSigns(t: SelfSignTest, answers: Record<string, string> = {}) {
  const ctx = publicSigningCtx(t.staff.workspaceId, "Signer", t.otherRecipientId);
  const who = { envelopeId: t.envelopeId, recipientId: t.otherRecipientId, accessVerified: true, ip: null, userAgent: null, now: new Date() };
  await recordConsent(ctx, { ...who, sessionVersion: await sessionVersionOf(t.otherRecipientId) });
  await submitSignature(ctx, { ...who, signatureDataUrl: strokePng(), inputs: { ...(await appliedBoxes(t.otherRecipientId)), ...answers } });
}
// Automatic placement adds a date box; these envelopes start without it, so each test says whether there is one.
async function make(options: { parallel?: boolean } = {}) {
  const t = await selfSignEnvelope({ other: "first", ...options, workspaces });
  await db.esigningDocumentFieldDefinition.deleteMany({ where: { recipientId: t.otherRecipientId, type: { not: "SIGNATURE" } } });
  return t;
}
const screenOf = async (browser: { token: string; cookie: string }) => loadStaffSigning((await loadLinkContext(browser.token, browser.cookie))!, true);
const mine = (t: SelfSignTest) => db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.recipientId } });

describe("one press after others filled in the documents", () => {
  it.each([["TEXT", "S$5,000"], ["CHECKBOX", "on"]] as const)("leads to the ordinary page for a %s box beside the date, and signs nothing", async (type, answer) => {
    const t = await make();
    await giveOther(t, "DATE_SIGNED");
    const boxId = await giveOther(t, type);
    await otherSigns(t, { [boxId]: answer });
    const browser = await openSignSession(t, "auto");
    const screen = await screenOf(browser);
    expect([screen.auto, screen.notice, Boolean(screen.saved.signature)]).toEqual([null, "read-first", true]);
    // An older page still open, or a post made by hand.
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("read-first");
    expect(await mine(t)).toMatchObject({ consentedAt: null, signedAt: null });
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: t.recipientId } })).toBe(0);
  });

  it("stays one press when the other only signed and dated", async () => {
    const t = await make();
    const dateId = await giveOther(t, "DATE_SIGNED");
    await otherSigns(t);
    // The date is there, and still does not count.
    expect((await db.esigningDocumentFieldValue.findFirstOrThrow({ where: { fieldDefinitionId: dateId } })).value).toBeTruthy();
    const browser = await openSignSession(t, "auto");
    const screen = await screenOf(browser);
    expect([screen.auto?.signatureCount, screen.notice]).toEqual([1, undefined]);
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("signed");
  });

  it("stays one press when the other only signed and left the boxes empty and not ticked", async () => {
    const t = await make();
    await giveOther(t, "TEXT");
    await giveOther(t, "CHECKBOX");
    await otherSigns(t);
    const browser = await openSignSession(t, "auto");
    const screen = await screenOf(browser);
    expect([screen.auto?.signatureCount, screen.notice]).toEqual([1, undefined]);
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("signed");
  });

  it("shows the pages when the other signed with words after the confirm screen was opened", async () => {
    const t = await make({ parallel: true });
    const boxId = await giveOther(t, "TEXT");
    const browser = await openSignSession(t, "auto");
    expect((await screenOf(browser)).auto).not.toBeNull();
    await otherSigns(t, { [boxId]: "S$5,000" });
    expect(noticeOf(await pressSigning(browser, "auto-sign"))).toBe("read-first");
    expect((await mine(t)).signedAt).toBeNull();
  });
});
