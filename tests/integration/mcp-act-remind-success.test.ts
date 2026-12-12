import "./load-test-env";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { draftExpiresAt } from "@/server/forms/draft-expiry";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { remindFormDraftTool } from "@/server/mcp/tools/remind-form-draft";
import { remindSignersTool } from "@/server/mcp/tools/remind-signers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Mail is written to the test outbox but reported as sent by smtp, so the emailed path is covered with no network.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { leaving } = await import("./helpers/mail-leaves");
  return { ...original, sendMail: leaving(original.sendMail) };
});

// The two reminders that are agent-callable, run to success as an agent through the real runner: a second guard deeper down, or a
// fork into a proposal, would show up here. Mail stays in the outbox on the test box.
const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"], ["forms", "READ"], ["forms", "UPDATE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-act-remind-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("act-remind", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };
  // Act tools start switched off, so the test switches these two on.
  for (const toolName of ["remind_signers", "remind_form_draft"]) await db.mcpToolSetting.create({ data: { workspaceId: staff.workspaceId, toolName, enabled: true } });
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

async function sentEnvelope(): Promise<string> {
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
  return envelopeId;
}

describe("act reminders run to success as an agent", () => {
  it("remind_signers emails the waiting signer and audits it", async () => {
    const envelopeId = await sentEnvelope();
    const result = await runMcpTool({
      ctx: agent, tool: remindSignersTool, args: { envelopeId, idempotencyKey: "signers-key-0001" }, scopes: ["remind_signers"], tokenId: "token-remind",
    });
    expect(result.isError).toBeFalsy();
    expect(JSON.stringify(result.content)).toContain("reminded");
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, subject: { startsWith: "Reminder:" } } });
    expect(mail.to).toEqual(["mei.ling@kopi.example"]);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_REMINDERS_SENT", resourceId: envelopeId } })).toBe(1);
  });

  it("remind_form_draft emails the resume link and audits it", async () => {
    const suffix = randomBytes(4).toString("hex");
    const form = await db.form.create({
      data: { workspaceId: staff.workspaceId, title: "Harbourline Logistics onboarding", slug: "hl-" + suffix, publicId: "hl-" + suffix, status: "PUBLISHED" },
    });
    const draft = await db.formDraft.create({
      data: {
        workspaceId: staff.workspaceId, formId: form.id, respondentName: "Arun Nair", respondentEmail: "arun@lonetree.example",
        draftTokenHash: randomBytes(16).toString("hex"), draftTokenEncrypted: encryptText("token-" + randomBytes(6).toString("hex")), answers: {}, expiresAt: draftExpiresAt(new Date()),
      },
    });
    const result = await runMcpTool({
      ctx: agent, tool: remindFormDraftTool, args: { formId: form.id, draftId: draft.id, idempotencyKey: "draft-key-0001" }, scopes: ["remind_form_draft"], tokenId: "token-remind",
    });
    expect(result.isError).toBeFalsy();
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, to: { has: "arun@lonetree.example" } } });
    expect(mail.status).toBe("SENT");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_REMINDED", resourceId: draft.id } });
    expect(audit.summary.startsWith("By agent")).toBe(true);
  });
});
