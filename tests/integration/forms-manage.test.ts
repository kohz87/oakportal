import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { PermissionError, ValidationError } from "@/lib/errors";
import { archiveForm } from "@/server/forms/archive-form";
import { createForm } from "@/server/forms/create-form";
import { deleteForm } from "@/server/forms/delete-form";
import { duplicateForm } from "@/server/forms/duplicate-form";
import { formAccessState } from "@/server/forms/public/form-access-state";
import { listForms } from "@/server/forms/list-forms";
import { setFormStatus } from "@/server/forms/set-form-status";
import { restoreForm } from "@/server/recycle-bin/restore-form";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Form-level management: duplicate, archive and unarchive, delete to the recycle bin and restore, and the list sort.
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => Buffer.from("pdf"),
}));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
  ["forms", "DELETE"],
];

let workspaceId: string;
let ctx: Ctx;
let readerCtx: Ctx;
let noDeleteCtx: Ctx;

beforeAll(async () => {
  const ws = await makeWorkspace("forms-manage");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  const readerRole = await makeRole(ws.id, [["forms", "READ"]]);
  const readerUser = await makeUser({ name: "ZZ UX TEST Reader" });
  await makeMembership(readerUser.id, ws.id, readerRole.id);
  const noDeleteRole = await makeRole(ws.id, [
    ["forms", "READ"],
    ["forms", "UPDATE"],
  ]);
  const noDeleteUser = await makeUser({ name: "ZZ UX TEST Editor" });
  await makeMembership(noDeleteUser.id, ws.id, noDeleteRole.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
  readerCtx = personCtx(readerUser.id, ws.id, readerRole.id);
  noDeleteCtx = personCtx(noDeleteUser.id, ws.id, noDeleteRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// A made-up form with two questions. Settings are written as stored when given. Published when asked.
async function makeForm(title: string, options: { settings?: unknown; publish?: boolean } = {}) {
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
  for (const [index, key] of ["first_name", "last_name"].entries()) {
    await db.formField.create({
      data: { workspaceId, formId: form.id, type: "SHORT_TEXT", key, label: key, position: index + 1, options: { choices: [], mapTo: null, presetId: null } as never },
    });
  }
  return form;
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 8));
const formOf = (id: string) => db.form.findUniqueOrThrow({ where: { id } });
const auditRows = (formId: string) => db.auditLog.findMany({ where: { workspaceId, resourceId: formId } });
// The sort is passed through as the list page sends it; listForms owns the order.
const listedIds = async (filter: { status?: "all" | "DRAFT" | "PUBLISHED" | "ARCHIVED"; sort?: string }) =>
  (await listForms(ctx, filter as never)).map((form) => form.id);

describe("managing a form as a whole", () => {
  it("duplicates a form as a new draft with the questions, no answers, and the settings as stored", async () => {
    const settings = {
      notifications: { completionRecipientEmails: ["staff@example.test"], attachmentMode: "link_only" },
      closesAt: "2031-06-30T10:00:00.000Z",
    };
    const original = await makeForm("Duplicate copy", { settings, publish: true });
    await db.formSubmission.create({ data: { workspaceId, formId: original.id, status: "COMPLETED", answers: {}, submittedAt: new Date() } });

    const copy = await duplicateForm(ctx, { formId: original.id });
    expect(copy.title).toBe(original.title + " (copy)");
    expect(copy.status).toBe("DRAFT");
    expect(copy.publicId).not.toBe(original.publicId);
    expect(copy.slug).not.toBe(original.slug);
    expect(copy.submissionsCount).toBe(0);

    const keys = await db.formField.findMany({ where: { formId: copy.id }, orderBy: { position: "asc" }, select: { key: true } });
    expect(keys.map((row) => row.key)).toEqual(["first_name", "last_name"]);
    expect(await db.formSubmission.count({ where: { formId: copy.id } })).toBe(0);
    expect(await db.formDraft.count({ where: { formId: copy.id } })).toBe(0);

    const copied = await formOf(copy.id);
    expect(copied.settings).toEqual(settings);
    expect(readFormSettings(copied.settings).notifications.enabled).toBe(false);
    expect(readFormSettings(copied.settings).closesAt?.toISOString()).toBe("2031-06-30T10:00:00.000Z");

    const again = await duplicateForm(ctx, { formId: original.id });
    expect(again.title).toBe(original.title + " (copy 2)");
    expect((await auditRows(again.id)).some((row) => row.summary.includes("Duplicated form"))).toBe(true);
  });

  it("refuses a duplicate from a user without forms create", async () => {
    const original = await makeForm("Duplicate reader");
    await expect(duplicateForm(readerCtx, { formId: original.id })).rejects.toThrow(PermissionError);
  });

  it("closes the public link when archived and returns a draft when unarchived", async () => {
    const form = await makeForm("Archive link", { publish: true });
    const open = formAccessState({ status: "PUBLISHED", deleted: false, settings: readFormSettings(form.settings) }, new Date());
    expect(open).toBe("open");

    await archiveForm(ctx, form.id);
    expect((await formOf(form.id)).status).toBe("ARCHIVED");
    const archived = formAccessState({ status: "ARCHIVED", deleted: false, settings: readFormSettings((await formOf(form.id)).settings) }, new Date());
    expect(archived).toBe("closed");

    await setFormStatus(ctx, form.id, "DRAFT");
    expect((await formOf(form.id)).status).toBe("DRAFT");
  });

  it("refuses to delete a form that is not archived, then deletes an archived one to the bin, hides it, and restores it", async () => {
    const form = await makeForm("Delete bin");
    await expect(deleteForm(ctx, { formId: form.id })).rejects.toThrow(ValidationError);
    expect((await formOf(form.id)).deletedAt).toBeNull();

    await archiveForm(ctx, form.id);
    await deleteForm(ctx, { formId: form.id });
    expect((await formOf(form.id)).deletedAt).not.toBeNull();
    expect(await listedIds({ status: "all" })).not.toContain(form.id);
    expect(formAccessState({ status: "ARCHIVED", deleted: true, settings: readFormSettings((await formOf(form.id)).settings) }, new Date())).toBe("hidden");

    await restoreForm(ctx, { id: form.id });
    const restored = await formOf(form.id);
    expect(restored.deletedAt).toBeNull();
    expect(restored.status).toBe("ARCHIVED");
    expect(await listedIds({ status: "all" })).toContain(form.id);
  });

  it("refuses a delete from a user without forms delete", async () => {
    const form = await makeForm("Delete reader");
    await archiveForm(ctx, form.id);
    await expect(deleteForm(noDeleteCtx, { formId: form.id })).rejects.toThrow(PermissionError);
    expect((await formOf(form.id)).deletedAt).toBeNull();
  });

  it("sorts the list by last change, by creation, and by name ignoring case", async () => {
    const tag = randomBytes(3).toString("hex");
    const kiwi = await makeForm("Sort b-kiwi " + tag);
    await pause();
    const apple = await makeForm("Sort A-apple " + tag);
    await pause();
    const mango = await makeForm("Sort c-mango " + tag);
    await pause();
    await db.form.update({ where: { id: kiwi.id }, data: { description: "changed last" } });
    const ours = [kiwi.id, apple.id, mango.id];
    const inOrder = async (sort: string) => (await listedIds({ status: "all", sort })).filter((id) => ours.includes(id));

    expect(await inOrder("updated")).toEqual([kiwi.id, mango.id, apple.id]);
    expect(await inOrder("created")).toEqual([mango.id, apple.id, kiwi.id]);
    expect(await inOrder("name")).toEqual([apple.id, kiwi.id, mango.id]);
  });

  it("writes an audit entry for each change to the form", async () => {
    const form = await makeForm("Audit trail");
    await archiveForm(ctx, form.id);
    await deleteForm(ctx, { formId: form.id });
    const summaries = (await auditRows(form.id)).map((row) => row.summary);
    expect(summaries.some((text) => text.includes("recycle bin"))).toBe(true);
    expect(summaries.some((text) => text.includes("archived"))).toBe(true);
  });
});
