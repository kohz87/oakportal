import "./load-test-env";

const held = vi.hoisted(() => ({ lockKey: "", locksDuringMail: [] as number[] }));

vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { db } = await import("@/lib/db/client");
  const { leaving } = await import("./helpers/mail-leaves");
  return {
    ...real,
    sendMail: async (...args: Parameters<typeof real.sendMail>) => {
      const rows = await db.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND granted AND objid = ((hashtext(${held.lockKey})::bigint & 4294967295)::text)::oid`;
      held.locksDuringMail.push(rows[0]!.n);
      return leaving(real.sendMail)(...args);
    },
  };
});
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { remindSigners } from "@/server/esigning/remind-signers";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-mail-outside-tx-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-mail-outside-tx", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

async function sentEnvelope() {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } } });
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] }],
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: [{ envelopeDocumentId: doc.envelopeDocumentId, recipientId: set.recipients[0]!.id, page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.05, type: "SIGNATURE" }],
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: "EMAIL", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  return { envelopeId, recipientId: set.recipients[0]!.id };
}

describe("signing mail is sent outside the database transaction", () => {
  it("holds no per-envelope lock while a reminder is mailed, and still records the reminder", async () => {
    const { envelopeId } = await sentEnvelope();
    held.lockKey = "remind-signers:" + envelopeId;
    held.locksDuringMail = [];
    expect(await remindSigners(staff.ctx, { envelopeId })).toEqual({ reminded: 1, emailFailed: [], maybeSent: [], skipped: [] });
    expect(held.locksDuringMail).toEqual([0]);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_REMINDERS_SENT", resourceId: envelopeId } })).toBe(1);
  });

  it("holds no per-signer lock while a resend is mailed, and still records the resend", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    held.lockKey = "resend-signer:" + recipientId;
    held.locksDuringMail = [];
    expect((await resendToRecipient(staff.ctx, { envelopeId, recipientId })).emailed).toBe(true);
    expect(held.locksDuringMail).toEqual([0]);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, recipientId, action: "LINK_RESENT" } })).toBe(1);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } })).lastReminderAt).not.toBeNull();
  });
});
