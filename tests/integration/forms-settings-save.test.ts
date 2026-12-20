import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { createForm } from "@/server/forms/create-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { saveFormField } from "@/server/forms/save-form-field";
import { saveFormSettings } from "@/server/forms/save-form-settings";
import { setFieldValidation } from "@/server/forms/set-field-validation";
import { formAccessState } from "@/server/forms/public/form-access-state";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The form settings cards: each card saves its own keys, merged one level deep, with an audit entry when something changed.
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => Buffer.from("pdf"),
}));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let workspaceId: string;
let ctx: Ctx;
let readerCtx: Ctx;

beforeAll(async () => {
  const ws = await makeWorkspace("forms-settings-save");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  const readerRole = await makeRole(ws.id, [["forms", "READ"]]);
  const readerUser = await makeUser({ name: "ZZ UX TEST Reader" });
  await makeMembership(readerUser.id, ws.id, readerRole.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
  readerCtx = personCtx(readerUser.id, ws.id, readerRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string;
  choices?: string[];
  validation?: unknown;
}

// A made-up form with the questions given and the settings as stored. Published when asked.
async function makeForm(title: string, options: { rows?: Row[]; settings?: unknown; publish?: boolean } = {}) {
  const form = await createForm(ctx, { title: "ZZ UX TEST " + title + " " + randomBytes(3).toString("hex") });
  await db.form.update({
    where: { id: form.id },
    data: {
      status: options.publish ? "PUBLISHED" : "DRAFT",
      publicId: "zz-" + randomBytes(6).toString("hex"),
      slug: "zz-ux-test-" + randomBytes(4).toString("hex"),
      ...(options.settings === undefined ? {} : { settings: options.settings as never }),
    },
  });
  const ids = new Map<string, string>();
  for (const [index, row] of (options.rows ?? []).entries()) {
    const created = await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: row.type,
        key: row.key,
        label: row.label,
        position: index + 1,
        options: { choices: row.choices ?? [], mapTo: null, presetId: null } as never,
        ...(row.validation === undefined ? {} : { validation: row.validation as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, title: form.title, ids };
}

const storedSettings = async (formId: string) => (await db.form.findUniqueOrThrow({ where: { id: formId } })).settings as Record<string, unknown>;
const auditCount = (formId: string) => db.auditLog.count({ where: { workspaceId, resourceId: formId } });
const accessOf = async (formId: string, status: "PUBLISHED" | "ARCHIVED" = "PUBLISHED") =>
  formAccessState({ status, deleted: false, settings: readFormSettings(await storedSettings(formId)) }, new Date());

describe("saving the form settings cards", () => {
  it("saves the thank-you title and keeps the other completion keys and the untouched settings (regression)", async () => {
    const made = await makeForm("Thank you keep", {
      settings: {
        completion: { reviewStep: true, submitLabel: "Send it", showPdfActions: false, successTitle: "Old title" },
        i18n: { defaultLocale: "en", enabledLocales: ["en", "zh-Hans"], allowLocaleSwitch: true, translations: {} },
        template: { key: "zz-template", version: 2, definitionHash: "abc123", installedAt: "2026-01-01T00:00:00.000Z", lockedAt: null },
        backgroundImageUrl: "https://example.test/bg.png",
        panelOpacity: 80,
      },
    });
    const before = await storedSettings(made.formId);
    await saveFormSettings(ctx, { formId: made.formId, patch: { completion: { successTitle: "New title" } } });
    const after = await storedSettings(made.formId);
    expect(after.completion).toEqual({ reviewStep: true, submitLabel: "Send it", showPdfActions: false, successTitle: "New title" });
    for (const key of ["i18n", "template", "backgroundImageUrl", "panelOpacity"]) {
      expect(JSON.stringify(after[key])).toBe(JSON.stringify(before[key]));
    }
  });

  it("keeps an imported form's staff emails off after a drafts save (regression)", async () => {
    const made = await makeForm("Imported off", {
      settings: { notifications: { completionRecipientEmails: ["staff@example.test"], attachmentMode: "link_only" } },
    });
    const before = await storedSettings(made.formId);
    await saveFormSettings(ctx, { formId: made.formId, patch: { drafts: { autoDeleteDays: 20 } } });
    const after = await storedSettings(made.formId);
    expect(readFormSettings(after).notifications.enabled).toBe(false);
    expect(after.notifications).toEqual(before.notifications);
    expect((after.notifications as Record<string, unknown>).staffEmailEnabled).toBeUndefined();
  });

  it("refuses staff emails on with no recipient, accepts them with one, and the audit names no address", async () => {
    const made = await makeForm("Staff emails");
    await expect(
      saveFormSettings(ctx, { formId: made.formId, patch: { notifications: { staffEmailEnabled: true } } }),
    ).rejects.toThrow(ValidationError);
    expect(readFormSettings(await storedSettings(made.formId)).notifications.enabled).toBe(false);

    await saveFormSettings(ctx, {
      formId: made.formId,
      patch: { notifications: { completionRecipientEmails: ["staff@example.test"], staffEmailEnabled: true } },
    });
    expect(readFormSettings(await storedSettings(made.formId)).notifications.enabled).toBe(true);
    const audit = await db.auditLog.findFirstOrThrow({
      where: { workspaceId, resourceId: made.formId, summary: { contains: "Turned staff emails on" } },
    });
    expect(audit.summary).not.toContain("@");
  });

  it("stores the number of days drafts are kept, and reads 14 days when none is stored", async () => {
    // How long a draft really lives is applied where drafts are saved (the draft lifetime reader), not by this save.
    const stored = await makeForm("Draft days stored", { publish: true });
    await saveFormSettings(ctx, { formId: stored.formId, patch: { drafts: { enabled: true, autoDeleteDays: 21 } } });
    expect(readFormSettings(await storedSettings(stored.formId)).drafts.autoDeleteDays).toBe(21);
    const none = await makeForm("Draft days default", { publish: true, settings: {} });
    expect(readFormSettings(await storedSettings(none.formId)).drafts.autoDeleteDays).toBe(14);
  });

  it("stops saving to finish later when drafts are switched off, and an imported form without the newer key is off too", async () => {
    const made = await makeForm("Drafts off", { publish: true });
    await saveFormSettings(ctx, { formId: made.formId, patch: { drafts: { enabled: false } } });
    expect(readFormSettings(await storedSettings(made.formId)).saveAndContinue).toBe(false);
    await expect(saveFormDraft(ctx, { formId: made.formId, answers: {} })).rejects.toThrow(ConflictError);

    const imported = await makeForm("Drafts imported off", { publish: true, settings: { drafts: { enabled: false } } });
    expect(readFormSettings(await storedSettings(imported.formId)).saveAndContinue).toBe(false);
  });

  it("closes the form when its closing time has passed, reopens when cleared, and closes when not accepting", async () => {
    const made = await makeForm("Closing", { publish: true });
    await saveFormSettings(ctx, { formId: made.formId, patch: { closesAt: "2020-01-01T00:00:00.000Z" } });
    expect(await accessOf(made.formId)).toBe("closed");
    await saveFormSettings(ctx, { formId: made.formId, patch: { closesAt: null } });
    expect(await accessOf(made.formId)).toBe("open");
    await saveFormSettings(ctx, { formId: made.formId, patch: { acceptingResponses: false } });
    expect(await accessOf(made.formId)).toBe("closed");
  });

  it("writes the logo and footer switches to hideLogo and hideFooter", async () => {
    const made = await makeForm("Logo footer");
    await saveFormSettings(ctx, { formId: made.formId, patch: { hideLogo: true, hideFooter: true } });
    let read = readFormSettings(await storedSettings(made.formId));
    expect(read.hideLogo).toBe(true);
    expect(read.hideFooter).toBe(true);
    await saveFormSettings(ctx, { formId: made.formId, patch: { hideLogo: false } });
    read = readFormSettings(await storedSettings(made.formId));
    expect(read.hideLogo).toBe(false);
    expect(read.hideFooter).toBe(true);
  });

  it("saves the PDF file name template up to 240 characters and refuses 241", async () => {
    const made = await makeForm("File names");
    const template = "[form_title]-" + "a".repeat(227);
    expect(template).toHaveLength(240);
    await saveFormSettings(ctx, { formId: made.formId, patch: { fileNaming: { pdfTemplate: template } } });
    expect(((await storedSettings(made.formId)).fileNaming as Record<string, unknown>).pdfTemplate).toBe(template);
    await expect(
      saveFormSettings(ctx, { formId: made.formId, patch: { fileNaming: { pdfTemplate: template + "a" } } }),
    ).rejects.toThrow(ValidationError);
  });

  it("writes the upload file name template on a file question, keeps its size limit, and refuses other questions and keys", async () => {
    const made = await makeForm("Upload names", {
      rows: [
        { key: "bank_letter", type: "FILE_UPLOAD", label: "Bank letter", validation: { maxFileSizeMb: 10, allowMultipleFiles: true } },
        { key: "short_note", type: "SHORT_TEXT", label: "Short note" },
      ],
    });
    const fileId = made.ids.get("bank_letter") ?? "";
    await setFieldValidation(ctx, { formId: made.formId, fieldId: fileId, patch: { uploadFileNameTemplate: "[form_slug]-upload" } });
    const validation = (await db.formField.findUniqueOrThrow({ where: { id: fileId } })).validation as Record<string, unknown>;
    expect(validation.uploadFileNameTemplate).toBe("[form_slug]-upload");
    expect(validation.maxFileSizeMb).toBe(10);
    expect(validation.allowMultipleFiles).toBe(true);

    await expect(
      setFieldValidation(ctx, { formId: made.formId, fieldId: made.ids.get("short_note") ?? "", patch: { uploadFileNameTemplate: "x" } }),
    ).rejects.toThrow(ValidationError);
    await expect(setFieldValidation(ctx, { formId: made.formId, fieldId: fileId, patch: { maxLength: 5 } })).rejects.toThrow(ValidationError);
    const unchanged = (await db.formField.findUniqueOrThrow({ where: { id: fileId } })).validation as Record<string, unknown>;
    expect(unchanged.maxLength).toBeUndefined();
  });

  it("refuses an unknown response column, saves the known ones in form order, and the question switch agrees with the card", async () => {
    const made = await makeForm("Summary columns", {
      rows: [
        { key: "alpha_key", type: "SHORT_TEXT", label: "Alpha" },
        { key: "beta_key", type: "SHORT_TEXT", label: "Beta" },
        { key: "gamma_key", type: "SHORT_TEXT", label: "Gamma" },
      ],
    });
    await expect(
      saveFormSettings(ctx, { formId: made.formId, patch: { responseTable: { summaryFieldKeys: ["missing_key"] } } }),
    ).rejects.toThrow(ValidationError);
    await saveFormSettings(ctx, { formId: made.formId, patch: { responseTable: { summaryFieldKeys: ["gamma_key", "alpha_key"] } } });
    expect(readFormSettings(await storedSettings(made.formId)).responseTable.summaryFieldKeys).toEqual(["alpha_key", "gamma_key"]);

    await saveFormField(ctx, {
      formId: made.formId,
      fieldId: made.ids.get("alpha_key") ?? "",
      label: "Alpha",
      isRequired: false,
      setupPatch: { showOnSummary: false },
    });
    expect(readFormSettings(await storedSettings(made.formId)).responseTable.summaryFieldKeys).toEqual(["gamma_key"]);
  });

  it("writes nothing and no audit entry when the card's values are already saved", async () => {
    const made = await makeForm("No-op save");
    await saveFormSettings(ctx, { formId: made.formId, patch: { hideLogo: true } });
    const auditsBefore = await auditCount(made.formId);
    const settingsBefore = JSON.stringify(await storedSettings(made.formId));
    await saveFormSettings(ctx, { formId: made.formId, patch: { hideLogo: true } });
    expect(await auditCount(made.formId)).toBe(auditsBefore);
    expect(JSON.stringify(await storedSettings(made.formId))).toBe(settingsBefore);
  });

  it("names the thank-you page change in the audit entry", async () => {
    const made = await makeForm("Audit thank you");
    await saveFormSettings(ctx, { formId: made.formId, patch: { completion: { successTitle: "Thanks" } } });
    const audit = await db.auditLog.findFirstOrThrow({
      where: { workspaceId, resourceId: made.formId, summary: { contains: "Changed the thank-you page on" } },
    });
    expect(audit.summary).toContain(made.title);
  });

  it("refuses a settings save from a user without forms update", async () => {
    const made = await makeForm("Reader settings");
    const auditsBefore = await auditCount(made.formId);
    await expect(saveFormSettings(readerCtx, { formId: made.formId, patch: { hideFooter: true } })).rejects.toThrow(PermissionError);
    expect(await auditCount(made.formId)).toBe(auditsBefore);
    expect((await storedSettings(made.formId))?.hideFooter).toBeUndefined();
  });
});
