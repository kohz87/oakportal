import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { mailProblemIds } from "../../src/app/(staff)/documents/esigning/[id]/_lib/mail-problem-ids";
import { getRecipientLinks } from "@/server/esigning/get-recipient-links";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { sessionVersionOf } from "./helpers/session-version-of";

// The signing links staff copy by hand: only the signers still to sign, each use audited without the links themselves.
const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-recipient-links", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  delete process.env.APP_PUBLIC_URL;
});

// A sent envelope, shared by hand, with three made-up signers in order.
async function sharedEnvelope() {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Links 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Links.pdf", bytes } } });
  const names = ["Mei Ling Tan", "Arun Nair", "Priya Shah"];
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: names.map((name, i) => ({ name, email: name.toLowerCase().replace(/ /g, ".") + i + "@kopi.example", type: "SIGNER" as const, documentIds: [doc.envelopeDocumentId] })),
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: set.recipients.map((r, i) => ({ envelopeDocumentId: doc.envelopeDocumentId, recipientId: r.id, page: 1, x: 0.1, y: 0.1 + i * 0.1, width: 0.3, height: 0.05, type: "SIGNATURE" as const })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: false, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  return { envelopeId, recipients: set.recipients };
}

describe("a failed-mail notice after the signer used the link", () => {
  it("is cleared by what the signing page really records", async () => {
    const { envelopeId, recipients } = await sharedEnvelope();
    const recipientId = recipients[0]!.id;
    await db.esigningEnvelopeEvent.create({
      data: { workspaceId: staff.workspaceId, envelopeId, recipientId, action: "EMAIL_FAILED", metadata: { mail: "invite" } },
    });
    const failed = async () => [...mailProblemIds((await getEnvelope(staff.ctx, { envelopeId })).events).failed];
    expect(await failed()).toEqual([recipientId]);
    await recordConsent(staff.ctx, { recipientId, sessionVersion: await sessionVersionOf(recipientId), envelopeId, ip: null, userAgent: null, now: new Date() });
    expect(await failed()).toEqual([]);
  });
});

describe("getRecipientLinks", () => {
  it("gives the links of the signers still to sign, in order, and leaves out one who has signed", async () => {
    const { envelopeId, recipients } = await sharedEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipients[0]!.id }, data: { status: "SIGNED" } });
    const result = await getRecipientLinks(staff.ctx, { envelopeId });
    expect(result.links.map((link) => link.name)).toEqual(["Arun Nair", "Priya Shah"]);
    for (const link of result.links) expect(link.url.startsWith("https://")).toBe(true);
  });

  it("writes one audit row for the showing, and its text holds no link", async () => {
    const { envelopeId } = await sharedEnvelope();
    await getRecipientLinks(staff.ctx, { envelopeId });
    const rows = await db.auditLog.findMany({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_LINK_COPIED", resourceId: envelopeId } });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.summary.includes("https://")).toBe(false);
  });

  it("refuses a read-only person, an agent, a draft and a lapsed envelope", async () => {
    const { envelopeId } = await sharedEnvelope();
    const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
    const reader = await makeUser({ name: "Arun Nair" });
    await makeMembership(reader.id, staff.workspaceId, role.id);
    const readerCtx: Ctx = personCtx(reader.id, staff.workspaceId, role.id);
    await expect(getRecipientLinks(readerCtx, { envelopeId })).rejects.toThrow();
    await expect(getRecipientLinks({ ...staff.ctx, actor: "agent" }, { envelopeId })).rejects.toThrow();

    const draft = await createEnvelopeDraft(staff.ctx, { title: "Draft links", companyId: staff.company.id });
    await expect(getRecipientLinks(staff.ctx, { envelopeId: draft.envelopeId })).rejects.toThrow();

    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiresAt: new Date(Date.now() - 60_000) } });
    await expect(getRecipientLinks(staff.ctx, { envelopeId })).rejects.toThrow();
  });
});
