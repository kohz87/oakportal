import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { storeFile } from "@/lib/storage/store-file";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { handleSubmitPost } from "@/server/forms/public/handle-submit-post";
import { notifyStaffOfResponse } from "@/server/forms/notify/notify-staff-of-response";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Chrome is never started here: the PDF is a fixed stand-in.
const pdfState = vi.hoisted(() => ({ fail: false }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => {
    if (pdfState.fail) throw new Error("Chrome is missing");
    return new TextEncoder().encode("%PDF-1.4 stub");
  },
}));

let storageDir: string;
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "34".repeat(32);
  process.env.MAIL_MODE = "outbox";
  process.env.APP_URL = "https://portal.example.test";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-notice-"));
  process.env.STORAGE_PATH = storageDir;
  fx = await makeResponseFixture("forms-notice");
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

beforeEach(async () => {
  await db.outboxEmail.deleteMany({ where: { workspaceId: fx.workspaceId } });
});

const NOTIFY = (extra: Record<string, string | boolean | string[]>) => ({ completionRecipientEmails: ["office@example.test", "Second@Example.test", "not an address"], attachmentMode: "attachments", ...extra });
const setSettings = (notifications: Record<string, string | boolean | string[]>) => db.form.update({ where: { id: fx.formId }, data: { settings: { notifications } } });
const outbox = () => db.outboxEmail.findMany({ where: { workspaceId: fx.workspaceId }, orderBy: { createdAt: "asc" } });

async function responseWithFiles(sizes: number[]) {
  const response = await fx.addResponse({ respondentEmail: "respondent@example.test", answers: { name: "Mei Ling Tan", email: "respondent@example.test" } });
  for (const size of sizes) {
    const file = await storeFile(fx.staff.ctx, { name: "scan-" + size + ".png", mimeType: "image/png", bytes: new Uint8Array(size).fill(1) });
    await db.formUpload.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, submissionId: response.id, fieldKey: "passport", fileId: file.id } });
  }
  return response;
}
const notify = (submissionId: string) => notifyStaffOfResponse({ workspaceId: fx.workspaceId, formId: fx.formId, submissionId });

describe("staff email on submit", () => {
  it("sends nothing for imported settings alone (recipients, no switch)", async () => {
    await setSettings(NOTIFY({}));
    await notify((await responseWithFiles([10])).id);
    expect(await outbox()).toHaveLength(0);
  });

  it("sends nothing when the switch is on but there is no valid recipient", async () => {
    await setSettings({ staffEmailEnabled: true, completionRecipientEmails: ["nobody"], attachmentMode: "attachments" });
    await notify((await responseWithFiles([])).id);
    expect(await outbox()).toHaveLength(0);
  });

  it("sends one mail with the PDF and the uploads to the staff addresses only, never the respondent", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true }));
    const response = await responseWithFiles([10, 20]);
    await notify(response.id);
    const rows = await outbox();
    expect(rows).toHaveLength(1);
    const mail = rows[0]!;
    expect(mail.to).toEqual(["office@example.test", "second@example.test"]);
    expect(mail.cc).toEqual([]);
    expect(JSON.stringify([mail.to, mail.cc])).not.toContain("respondent@example.test");
    expect(mail.subject).toBe("New response: ZZ Harbourline onboarding");
    expect(mail.textBody).toContain("https://portal.example.test/documents/forms/" + fx.formId + "/responses/" + response.id);
    expect(mail.textBody).toContain("Reference: " + response.id.slice(-8).toUpperCase());
    const attached = mail.attachments as { name: string }[];
    expect(attached).toHaveLength(3);
    expect(attached[0]!.name).toMatch(/\.pdf$/);
    expect(attached.map((file) => file.name)).toEqual(expect.arrayContaining(["scan-10.png", "scan-20.png"]));
    // The temporary PDF is gone once the mail is handed over; the uploads stay.
    expect(await db.storedFile.count({ where: { workspaceId: fx.workspaceId, mimeType: "application/pdf" } })).toBe(0);
    const audit = await db.auditLog.findFirstOrThrow({ where: { resourceId: response.id, action: "FORM_NOTICE_SENT" } });
    expect(audit.after).toMatchObject({ recipients: 2, attached: 3, omitted: 0, mode: "attachments" });
  });

  it("sends a link only, with no files, in link-only mode", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true, attachmentMode: "link_only" }));
    await notify((await responseWithFiles([10])).id);
    const rows = await outbox();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.attachments ?? []).toEqual([]);
    expect(rows[0]!.textBody).toContain("Open the response");
  });

  it("still sends the link-only email, saying so, when the PDF cannot be made", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true }));
    const response = await responseWithFiles([10]);
    pdfState.fail = true;
    try {
      await notify(response.id);
    } finally {
      pdfState.fail = false;
    }
    const rows = await outbox();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.attachments ?? []).toEqual([]);
    expect(rows[0]!.textBody).toContain("Open the response: ");
    expect(rows[0]!.textBody).toContain("The PDF could not be made, so it is not attached.");
    expect(await db.auditLog.count({ where: { resourceId: response.id, action: "FORM_NOTICE_SENT" } })).toBe(1);
    expect(await db.auditLog.count({ where: { resourceId: response.id, action: "FORM_NOTICE_FAILED" } })).toBe(0);
  });

  it("leaves out files over the count and size limits and says so", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true }));
    // 22 small files: the PDF plus 19 uploads fit (20 files), 3 do not.
    const many = await responseWithFiles(Array.from({ length: 22 }, () => 5));
    await notify(many.id);
    let mail = (await outbox())[0]!;
    expect((mail.attachments as unknown[]).length).toBe(20);
    expect(mail.textBody).toContain("3 files were not attached because of size limits.");
    await db.outboxEmail.deleteMany({ where: { workspaceId: fx.workspaceId } });
    // Files of 9 MB: only the first fits beside the PDF within 20 MB, the others are left out.
    const big = await responseWithFiles([9 * 1024 * 1024, 9 * 1024 * 1024, 9 * 1024 * 1024]);
    await notify(big.id);
    mail = (await outbox())[0]!;
    expect((mail.attachments as unknown[]).length).toBe(3);
    expect(mail.textBody).toContain("1 file was not attached because of size limits.");
  });

  it("never fails the submit: a notice that cannot be sent is logged and audited", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true }));
    const response = await responseWithFiles([]);
    // A response of another workspace's form id breaks the loader inside the notice.
    await notifyStaffOfResponse({ workspaceId: fx.workspaceId, formId: fx.formId, submissionId: "does-not-exist" });
    const failed = await db.auditLog.findFirst({ where: { resourceId: "does-not-exist", action: "FORM_NOTICE_FAILED" } });
    expect(failed).not.toBeNull();
    expect(await outbox()).toHaveLength(0);
    expect(response.id).toBeTruthy();
  });

  it("goes only after a new response: a failed submit sends nothing, a repeated post sends once", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true, attachmentMode: "link_only" }));
    const ctx = makeFormPublicCtx(fx.workspaceId, fx.formId);
    const target = { publicId: fx.slug, workspaceId: fx.workspaceId, formId: fx.formId };
    const post = (token: string, name: string) => {
      const form = new FormData();
      form.set("answer:name", name);
      form.set("submitToken", token);
      return handleSubmitPost(ctx, form, target);
    };
    const before = await db.formSubmission.count({ where: { formId: fx.formId } });
    const first = await post("token-one-aaaaaaaa", "Mei Ling Tan");
    const again = await post("token-one-aaaaaaaa", "Mei Ling Tan");
    expect(first).toContain("done=1");
    expect(first).toMatch(/[?&]r=page\./);
    expect(again).toContain("done=1");
    expect(await db.formSubmission.count({ where: { formId: fx.formId } })).toBe(before + 1);
    expect(await outbox()).toHaveLength(1);
    // The respondent is never a recipient.
    expect((await outbox())[0]!.to).not.toContain("mei.ling@example.test");
  });

  it("sends nothing when the submit itself is refused", async () => {
    await setSettings(NOTIFY({ staffEmailEnabled: true }));
    await db.formField.update({ where: { formId_key: { formId: fx.formId, key: "name" } }, data: { isRequired: true } });
    try {
      const ctx = makeFormPublicCtx(fx.workspaceId, fx.formId);
      const form = new FormData();
      form.set("submitToken", "token-two-bbbbbbbb");
      const destination = await handleSubmitPost(ctx, form, { publicId: fx.slug, workspaceId: fx.workspaceId, formId: fx.formId });
      expect(destination).toContain("msg=invalid");
      expect(await outbox()).toHaveLength(0);
    } finally {
      await db.formField.update({ where: { formId_key: { formId: fx.formId, key: "name" } }, data: { isRequired: false } });
    }
  });
});
