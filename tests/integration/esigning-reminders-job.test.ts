import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { AppError } from "@/lib/errors";
import { DAY_MS } from "@/lib/time/ms-constants";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

// The daily job's own summary. It runs over this test's workspace only, and one address is made to fail.
const mocks = vi.hoisted(() => ({ ids: [] as string[], failFor: "" }));
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: async () => mocks.ids }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { leaving } = await import("./helpers/mail-leaves");
  return {
    ...actual,
    sendMail: (ctx: Ctx, msg: Parameters<typeof actual.sendMail>[1]) =>
      msg.to[0] === mocks.failFor ? Promise.reject(new AppError("The mail could not be sent.", "MAIL_FAILED", 502)) : leaving(actual.sendMail)(ctx, msg),
  };
});

import { esigningRemindersJob } from "@/lib/jobs/jobs/esigning-reminders";

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-reminders-job-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-reminders-job", SIGNING_GRANTS);
  mocks.ids = [staff.workspaceId];
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

describe("esigningRemindersJob", () => {
  it("counts a reminder that failed as failed, and still sends the others", async () => {
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
    const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } } });
    const set = await setEnvelopeRecipients(staff.ctx, {
      envelopeId,
      signingOrder: "PARALLEL",
      recipients: [
        { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] },
        { name: "Arun Nair", email: "arun.nair@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] },
      ],
    });
    await setEnvelopeFields(staff.ctx, {
      envelopeId,
      fields: set.recipients.map((r, i) => ({ envelopeDocumentId: doc.envelopeDocumentId, recipientId: r.id, page: 1, x: 0.1, y: 0.1 + i * 0.1, width: 0.3, height: 0.05, type: "SIGNATURE" as const })),
    });
    await setEnvelopeDelivery(staff.ctx, {
      envelopeId, deliveryMethod: "EMAIL", expiresAt: null, remindersEnabled: true, reminderEveryDays: 1, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true,
    });
    await sendEnvelope(staff.ctx, { envelopeId });
    // Old enough for the daily reminder to be due.
    await db.esigningEnvelopeRecipient.updateMany({ where: { envelopeId }, data: { updatedAt: new Date(Date.now() - 2 * DAY_MS) } });
    mocks.failFor = "mei.ling@kopi.example";
    const log = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    expect(await esigningRemindersJob({ runId: "test", log })).toBe("Finished with problems: Sent 1 e-signing reminders, 1 failed, across 1 workspaces");
  });
});
